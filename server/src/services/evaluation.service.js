import { env } from '../config/env.js';
import { Answer } from '../models/Answer.js';
import { EvaluationReport } from '../models/EvaluationReport.js';
import { Interview } from '../models/Interview.js';
import { Question } from '../models/Question.js';
import {
  buildEvaluationPrompt,
  EVALUATION_SYSTEM_INSTRUCTION,
} from '../prompts/interview.prompts.js';
import { AppError } from '../utils/AppError.js';
import { generateJsonFromGemini } from './gemini.service.js';
import {
  findOwnedInterview,
  formatAnswer,
  formatInterview,
  formatPublicQuestion,
} from './interview.service.js';

const STALE_EVALUATION_MS = 2 * 60 * 1000;

const roundOneDecimal = (num) => Math.round(num * 10) / 10;

const clampScore = (value, min = 0, max = 10) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return roundOneDecimal(Math.min(max, Math.max(min, num)));
};

const sanitizeStringArray = (arr, fallback = []) => {
  if (!Array.isArray(arr)) return fallback;
  const cleaned = arr
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallback;
};

const formatReport = (report) => {
  if (!report) return null;
  return {
    id: report._id,
    interview: report.interview,
    user: report.user,
    overallScore: report.overallScore,
    criteriaScores: report.criteriaScores,
    summary: report.summary,
    strengths: report.strengths,
    weaknesses: report.weaknesses,
    recommendedTopics: report.recommendedTopics,
    questionEvaluations: report.questionEvaluations,
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
};

const buildMergedItems = (questions, answers, report = null) => {
  const answerByQId = new Map(answers.map((a) => [a.question.toString(), a]));
  const evalByQId = new Map(
    (report?.questionEvaluations || []).map((ev) => [ev.question.toString(), ev])
  );

  return questions.map((q) => {
    const qId = q._id.toString();
    const ans = answerByQId.get(qId);
    const ev = evalByQId.get(qId);

    return {
      question: formatPublicQuestion(q),
      answer: ans
        ? formatAnswer(ans)
        : {
            question: q._id,
            answerText: '',
            timeTaken: 0,
            skipped: true,
            submittedAt: null,
          },
      evaluation: ev || null,
    };
  });
};

const validateAndNormalizeEvaluation = (parsed, sourceItems) => {
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.questionEvaluations)) {
    throw new AppError('AI evaluation response is missing questionEvaluations.', 502);
  }

  const summary = typeof parsed.summary === 'string' ? parsed.summary.trim() : '';
  if (!summary) {
    throw new AppError('AI evaluation response is missing an overall summary.', 502);
  }

  const rawEvalById = new Map();
  for (const item of parsed.questionEvaluations) {
    if (item?.questionId) {
      rawEvalById.set(String(item.questionId), item);
    }
  }

  const questionEvaluations = sourceItems.map((src, idx) => {
    const rawEval =
      rawEvalById.get(src.questionId) ||
      (parsed.questionEvaluations.length === sourceItems.length
        ? parsed.questionEvaluations[idx]
        : null);

    if (!rawEval) {
      throw new AppError(`Missing evaluation for question ${src.order}.`, 502);
    }

    const idealAnswer =
      typeof rawEval.idealAnswer === 'string' ? rawEval.idealAnswer.trim() : '';
    if (!idealAnswer) {
      throw new AppError(`Missing idealAnswer for question ${src.order}.`, 502);
    }

    const isUnanswered = src.skipped || !src.answerText.trim();

    if (isUnanswered) {
      return {
        question: src.questionId,
        score: 0,
        feedback:
          typeof rawEval.feedback === 'string' && rawEval.feedback.trim()
            ? rawEval.feedback.trim()
            : 'This question was skipped, so no response was evaluated.',
        idealAnswer,
        strengths: [],
        improvements: sanitizeStringArray(rawEval.improvements, [
          'Attempt a structured response covering the core concepts.',
        ]),
        criteriaBreakdown: {
          technicalCorrectness: 0,
          relevance: 0,
          conceptualUnderstanding: 0,
          communication: 0,
        },
      };
    }

    const rawCriteria = rawEval.criteriaBreakdown || {};
    const criteriaBreakdown = {
      technicalCorrectness: clampScore(rawCriteria.technicalCorrectness),
      relevance: clampScore(rawCriteria.relevance),
      conceptualUnderstanding: clampScore(rawCriteria.conceptualUnderstanding),
      communication: clampScore(rawCriteria.communication),
    };

    const computedQuestionScore = roundOneDecimal(
      (criteriaBreakdown.technicalCorrectness +
        criteriaBreakdown.relevance +
        criteriaBreakdown.conceptualUnderstanding +
        criteriaBreakdown.communication) /
        4
    );

    const feedback =
      typeof rawEval.feedback === 'string' && rawEval.feedback.trim()
        ? rawEval.feedback.trim()
        : 'Response evaluated against expected key points.';

    return {
      question: src.questionId,
      score: clampScore(computedQuestionScore, 0, 10),
      feedback,
      idealAnswer,
      strengths: sanitizeStringArray(rawEval.strengths),
      improvements: sanitizeStringArray(rawEval.improvements),
      criteriaBreakdown,
    };
  });

  const count = questionEvaluations.length || 1;
  const sumCriteria = questionEvaluations.reduce(
    (acc, ev) => {
      acc.technicalCorrectness += ev.criteriaBreakdown.technicalCorrectness;
      acc.relevance += ev.criteriaBreakdown.relevance;
      acc.conceptualUnderstanding += ev.criteriaBreakdown.conceptualUnderstanding;
      acc.communication += ev.criteriaBreakdown.communication;
      acc.totalScore += ev.score;
      return acc;
    },
    {
      technicalCorrectness: 0,
      relevance: 0,
      conceptualUnderstanding: 0,
      communication: 0,
      totalScore: 0,
    }
  );

  const criteriaScores = {
    technicalCorrectness: clampScore(sumCriteria.technicalCorrectness / count),
    relevance: clampScore(sumCriteria.relevance / count),
    conceptualUnderstanding: clampScore(sumCriteria.conceptualUnderstanding / count),
    communication: clampScore(sumCriteria.communication / count),
  };

  // Compute overallScore (0-100) server-side strictly from question scores
  const overallScore = Math.min(
    100,
    Math.max(0, Math.round((sumCriteria.totalScore / (count * 10)) * 100))
  );

  return {
    overallScore,
    criteriaScores,
    summary,
    strengths: sanitizeStringArray(parsed.strengths, [
      'Completed the interview session.',
    ]),
    weaknesses: sanitizeStringArray(parsed.weaknesses, [
      'Continue practicing structured explanations under time limits.',
    ]),
    recommendedTopics: sanitizeStringArray(parsed.recommendedTopics),
    questionEvaluations,
  };
};

export const evaluateInterviewSession = async (interviewId, userId) => {
  const interview = await findOwnedInterview(interviewId, userId);

  if (interview.status === 'created' || interview.status === 'in_progress') {
    throw new AppError('Complete the interview before evaluating answers', 400);
  }

  const [questions, answers, existingReport] = await Promise.all([
    Question.find({ interview: interview._id }).sort({ order: 1 }),
    Answer.find({ interview: interview._id }),
    EvaluationReport.findOne({ interview: interview._id }),
  ]);

  if (existingReport) {
    if (interview.status !== 'evaluated' || interview.evaluationStatus !== 'completed') {
      interview.status = 'evaluated';
      interview.evaluationStatus = 'completed';
      interview.evaluationError = '';
      await interview.save();
    }

    return {
      inProgress: false,
      interview: formatInterview(interview),
      evaluationStatus: 'completed',
      evaluationError: '',
      report: formatReport(existingReport),
      items: buildMergedItems(questions, answers, existingReport),
    };
  }

  const isFreshEvaluating =
    interview.evaluationStatus === 'evaluating' &&
    Date.now() - new Date(interview.updatedAt).getTime() < STALE_EVALUATION_MS;

  if (isFreshEvaluating) {
    return {
      inProgress: true,
      interview: formatInterview(interview),
      evaluationStatus: 'evaluating',
      evaluationError: '',
      report: null,
      items: buildMergedItems(questions, answers, null),
    };
  }

  const claimed = await Interview.findOneAndUpdate(
    {
      _id: interview._id,
      $or: [
        { evaluationStatus: { $ne: 'evaluating' } },
        { updatedAt: { $lt: new Date(Date.now() - STALE_EVALUATION_MS) } },
      ],
    },
    {
      $set: {
        evaluationStatus: 'evaluating',
        evaluationError: '',
      },
    },
    { new: true }
  );

  if (!claimed) {
    return {
      inProgress: true,
      interview: formatInterview(interview),
      evaluationStatus: 'evaluating',
      evaluationError: '',
      report: null,
      items: buildMergedItems(questions, answers, null),
    };
  }

  try {
    const answerByQId = new Map(answers.map((a) => [a.question.toString(), a]));
    const sourceItems = questions.map((q) => {
      const ans = answerByQId.get(q._id.toString());
      const answerText = ans?.answerText ? ans.answerText.trim() : '';
      const skipped = ans ? Boolean(ans.skipped) || !answerText : true;
      return {
        order: q.order,
        questionId: q._id.toString(),
        topic: q.topic,
        questionText: q.text,
        expectedKeyPoints: q.expectedKeyPoints || [],
        answerText,
        skipped,
        timeTaken: ans?.timeTaken ?? 0,
      };
    });

    const prompt = buildEvaluationPrompt({
      interview: claimed,
      items: sourceItems,
    });

    const normalized = await generateJsonFromGemini({
      prompt,
      systemInstruction: EVALUATION_SYSTEM_INSTRUCTION,
      validator: (parsed) => validateAndNormalizeEvaluation(parsed, sourceItems),
      maxRetries: 2,
      timeoutMs: Math.max(env.geminiTimeoutMs, 45000),
      temperature: 0.3,
    });

    let report;
    try {
      report = await EvaluationReport.create({
        interview: claimed._id,
        user: userId,
        ...normalized,
      });
    } catch (createErr) {
      if (createErr.code === 11000) {
        report = await EvaluationReport.findOne({ interview: claimed._id });
      } else {
        throw createErr;
      }
    }

    claimed.status = 'evaluated';
    claimed.evaluationStatus = 'completed';
    claimed.evaluationError = '';
    await claimed.save();

    return {
      inProgress: false,
      interview: formatInterview(claimed),
      evaluationStatus: 'completed',
      evaluationError: '',
      report: formatReport(report),
      items: buildMergedItems(questions, answers, report),
    };
  } catch (err) {
    claimed.evaluationStatus = 'failed';
    claimed.evaluationError = err.message || 'Evaluation failed';
    await claimed.save();
    throw err;
  }
};

export const getInterviewReport = async (interviewId, userId) => {
  const interview = await findOwnedInterview(interviewId, userId);

  const [questions, answers, report] = await Promise.all([
    Question.find({ interview: interview._id }).select('-expectedKeyPoints').sort({ order: 1 }),
    Answer.find({ interview: interview._id }),
    EvaluationReport.findOne({ interview: interview._id }),
  ]);

  return {
    interview: formatInterview(interview),
    evaluationStatus: report ? 'completed' : interview.evaluationStatus || 'idle',
    evaluationError: report ? '' : interview.evaluationError || '',
    report: formatReport(report),
    items: buildMergedItems(questions, answers, report),
  };
};
