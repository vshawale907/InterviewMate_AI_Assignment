import mongoose from 'mongoose';
import { Answer } from '../models/Answer.js';
import { Interview, INTERVIEW_CATEGORIES, INTERVIEW_DIFFICULTIES } from '../models/Interview.js';
import { Question } from '../models/Question.js';
import { AppError } from '../utils/AppError.js';
import { generateInterviewQuestions } from './questionGenerator.service.js';

const CLOSED_STATUSES = new Set(['completed', 'evaluated']);

export const formatInterview = (interview) => ({
  id: interview._id,
  user: interview.user,
  jobRole: interview.jobRole,
  category: interview.category,
  difficulty: interview.difficulty,
  totalQuestions: interview.totalQuestions,
  timePerQuestion: interview.timePerQuestion,
  status: interview.status,
  evaluationStatus: interview.evaluationStatus || 'idle',
  evaluationError: interview.evaluationError || '',
  startedAt: interview.startedAt,
  completedAt: interview.completedAt,
  createdAt: interview.createdAt,
  updatedAt: interview.updatedAt,
});

export const formatPublicQuestion = (question) => ({
  id: question._id,
  interview: question.interview,
  order: question.order,
  text: question.text,
  topic: question.topic,
});

export const formatAnswer = (answer) => ({
  id: answer._id,
  interview: answer.interview,
  question: answer.question,
  answerText: answer.answerText,
  timeTaken: answer.timeTaken,
  skipped: answer.skipped,
  submittedAt: answer.submittedAt,
});

export const findOwnedInterview = async (interviewId, userId) => {
  const interview = await Interview.findById(interviewId);

  if (!interview) {
    throw new AppError('Interview not found', 404);
  }

  if (interview.user.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to access this interview', 403);
  }

  return interview;
};

const computeSessionState = (interview, questions, answers) => {
  const answerByQuestionId = new Map(
    answers.map((ans) => [ans.question.toString(), ans])
  );

  let answeredCount = 0;
  let skippedCount = 0;
  let totalTimeTakenSeconds = 0;

  for (const ans of answers) {
    if (ans.skipped) {
      skippedCount += 1;
    } else if (ans.answerText && ans.answerText.trim().length > 0) {
      answeredCount += 1;
    }
    totalTimeTakenSeconds += Number(ans.timeTaken) || 0;
  }

  const firstUnansweredIndex = questions.findIndex(
    (q) => !answerByQuestionId.has(q._id.toString())
  );
  const currentQuestionIndex =
    firstUnansweredIndex >= 0
      ? firstUnansweredIndex
      : Math.max(0, questions.length - 1);

  const totalSessionBudget = interview.totalQuestions * interview.timePerQuestion;
  let remainingTime = interview.timePerQuestion;
  let remainingSessionTime = totalSessionBudget;

  if (CLOSED_STATUSES.has(interview.status)) {
    remainingTime = 0;
    remainingSessionTime = 0;
  } else if (interview.status === 'in_progress' && interview.startedAt) {
    const elapsedSinceStart = Math.max(
      0,
      Math.floor((Date.now() - new Date(interview.startedAt).getTime()) / 1000)
    );
    const currentQuestionElapsed = Math.max(0, elapsedSinceStart - totalTimeTakenSeconds);
    remainingTime = Math.max(0, interview.timePerQuestion - currentQuestionElapsed);
    remainingSessionTime = Math.max(0, totalSessionBudget - elapsedSinceStart);
  }

  return {
    progress: {
      totalQuestions: questions.length,
      answeredCount,
      skippedCount,
      completedCount: answers.length,
      remainingCount: Math.max(0, questions.length - answers.length),
      currentQuestionIndex,
    },
    remainingTime,
    remainingSessionTime,
  };
};

export const createInterviewSession = async (userId, payload) => {
  const {
    jobRole,
    category,
    difficulty,
    totalQuestions,
    timePerQuestion = 120,
  } = payload;

  const generatedQuestions = await generateInterviewQuestions({
    jobRole,
    category,
    difficulty,
    totalQuestions,
  });

  const interview = await Interview.create({
    user: userId,
    jobRole,
    category,
    difficulty,
    totalQuestions,
    timePerQuestion,
    status: 'created',
  });

  try {
    const questionDocs = generatedQuestions.map((q) => ({
      interview: interview._id,
      user: userId,
      order: q.order,
      text: q.text,
      topic: q.topic,
      expectedKeyPoints: q.expectedKeyPoints,
    }));

    const savedQuestions = await Question.insertMany(questionDocs);

    return {
      interview: formatInterview(interview),
      questions: savedQuestions.map(formatPublicQuestion),
    };
  } catch (err) {
    await Interview.findByIdAndDelete(interview._id);
    throw err;
  }
};

export const getInterviewById = async (interviewId, userId) => {
  const interview = await findOwnedInterview(interviewId, userId);

  const questions = await Question.find({ interview: interview._id })
    .select('-expectedKeyPoints')
    .sort({ order: 1 });

  return {
    interview: formatInterview(interview),
    questions: questions.map(formatPublicQuestion),
  };
};

export const startInterviewSession = async (interviewId, userId) => {
  const interview = await findOwnedInterview(interviewId, userId);

  if (CLOSED_STATUSES.has(interview.status)) {
    throw new AppError('This interview has already been completed', 400);
  }

  if (interview.status !== 'in_progress') {
    interview.status = 'in_progress';
    interview.startedAt = interview.startedAt || new Date();
    await interview.save();
  }

  return {
    interview: formatInterview(interview),
  };
};

export const upsertInterviewAnswer = async (interviewId, userId, payload) => {
  const interview = await findOwnedInterview(interviewId, userId);

  if (CLOSED_STATUSES.has(interview.status)) {
    throw new AppError('Cannot submit answers to a completed interview', 400);
  }

  const { questionId, answerText = '', timeTaken = 0, skipped = false } = payload;

  const question = await Question.findOne({
    _id: questionId,
    interview: interview._id,
  });

  if (!question) {
    throw new AppError('Question not found for this interview', 404);
  }

  if (interview.status === 'created') {
    interview.status = 'in_progress';
    interview.startedAt = interview.startedAt || new Date();
    await interview.save();
  }

  const normalizedSkipped = Boolean(skipped);
  const normalizedText = normalizedSkipped ? '' : String(answerText).trim();

  const answer = await Answer.findOneAndUpdate(
    { interview: interview._id, question: question._id },
    {
      $set: {
        user: userId,
        answerText: normalizedText,
        timeTaken: Number(timeTaken) || 0,
        skipped: normalizedSkipped,
        submittedAt: new Date(),
      },
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return {
    answer: formatAnswer(answer),
  };
};

export const getInterviewSession = async (interviewId, userId) => {
  const interview = await findOwnedInterview(interviewId, userId);

  const [questions, answers] = await Promise.all([
    Question.find({ interview: interview._id })
      .select('-expectedKeyPoints')
      .sort({ order: 1 }),
    Answer.find({ interview: interview._id }).sort({ submittedAt: 1 }),
  ]);

  const sessionMetrics = computeSessionState(interview, questions, answers);

  return {
    interview: formatInterview(interview),
    questions: questions.map(formatPublicQuestion),
    answers: answers.map(formatAnswer),
    ...sessionMetrics,
  };
};

export const finishInterviewSession = async (interviewId, userId) => {
  const interview = await findOwnedInterview(interviewId, userId);

  const [questions, existingAnswers] = await Promise.all([
    Question.find({ interview: interview._id }).select('_id').sort({ order: 1 }),
    Answer.find({ interview: interview._id }),
  ]);

  if (!CLOSED_STATUSES.has(interview.status)) {
    const answeredQuestionIds = new Set(
      existingAnswers.map((ans) => ans.question.toString())
    );

    const unansweredDocs = questions
      .filter((q) => !answeredQuestionIds.has(q._id.toString()))
      .map((q) => ({
        interview: interview._id,
        question: q._id,
        user: userId,
        answerText: '',
        timeTaken: 0,
        skipped: true,
        submittedAt: new Date(),
      }));

    if (unansweredDocs.length > 0) {
      await Answer.insertMany(unansweredDocs, { ordered: false }).catch((err) => {
        if (err.code !== 11000) throw err;
      });
    }

    const now = new Date();
    interview.status = 'completed';
    interview.startedAt = interview.startedAt || now;
    interview.completedAt = now;
    await interview.save();
  }

  const finalAnswers = await Answer.find({ interview: interview._id });
  const answeredCount = finalAnswers.filter(
    (ans) => !ans.skipped && ans.answerText && ans.answerText.trim().length > 0
  ).length;
  const skippedCount = finalAnswers.filter((ans) => ans.skipped).length;

  return {
    interview: formatInterview(interview),
    summary: {
      totalQuestions: questions.length,
      answeredCount,
      skippedCount,
    },
  };
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getInterviewHistory = async (userId, options = {}) => {
  const {
    page = 1,
    limit = 10,
    category,
    difficulty,
    role,
    sortBy = 'date',
    sortOrder = 'desc',
  } = options;

  const matchStage = { user: new mongoose.Types.ObjectId(userId) };
  if (category && INTERVIEW_CATEGORIES.includes(category)) {
    matchStage.category = category;
  }
  if (difficulty && INTERVIEW_DIFFICULTIES.includes(difficulty)) {
    matchStage.difficulty = difficulty;
  }
  if (role && typeof role === 'string' && role.trim()) {
    matchStage.jobRole = { $regex: escapeRegex(role.trim()), $options: 'i' };
  }

  const sortDir = sortOrder === 'asc' ? 1 : -1;
  const sortStage =
    sortBy === 'score'
      ? { _hasScore: -1, overallScore: sortDir, createdAt: -1 }
      : { createdAt: sortDir, _id: sortDir };

  const skip = (page - 1) * limit;

  const [results, totalDocs] = await Promise.all([
    Interview.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'evaluationreports',
          localField: '_id',
          foreignField: 'interview',
          as: 'report',
        },
      },
      { $unwind: { path: '$report', preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          overallScore: { $ifNull: ['$report.overallScore', null] },
          _hasScore: {
            $cond: [{ $ne: [{ $ifNull: ['$report.overallScore', null] }, null] }, 1, 0],
          },
        },
      },
      { $sort: sortStage },
      { $skip: skip },
      { $limit: limit },
      {
        $project: {
          _id: 1,
          jobRole: 1,
          category: 1,
          difficulty: 1,
          status: 1,
          totalQuestions: 1,
          timePerQuestion: 1,
          createdAt: 1,
          updatedAt: 1,
          completedAt: 1,
          overallScore: 1,
        },
      },
    ]),
    Interview.countDocuments(matchStage),
  ]);

  const totalPages = Math.ceil(totalDocs / limit);

  return {
    interviews: results,
    pagination: {
      page,
      limit,
      total: totalDocs,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};
