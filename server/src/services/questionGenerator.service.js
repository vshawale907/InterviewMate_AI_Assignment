import {
  buildQuestionGenerationPrompt,
  QUESTION_GENERATOR_SYSTEM_INSTRUCTION,
} from '../prompts/interview.prompts.js';
import { AppError } from '../utils/AppError.js';
import { generateJsonFromGemini } from './gemini.service.js';

const normalizeQuestionKey = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const validateGeneratedQuestions = (parsed, expectedCount) => {
  if (!parsed || !Array.isArray(parsed.questions)) {
    throw new AppError('AI response is missing a valid questions array.', 502);
  }

  const seen = new Set();
  const uniqueQuestions = [];

  for (const item of parsed.questions) {
    const text = typeof item?.text === 'string' ? item.text.trim() : '';
    const topic = typeof item?.topic === 'string' ? item.topic.trim() : '';
    const rawPoints = Array.isArray(item?.expectedKeyPoints) ? item.expectedKeyPoints : [];
    const expectedKeyPoints = rawPoints
      .map((point) => (typeof point === 'string' ? point.trim() : ''))
      .filter(Boolean);

    if (!text || !topic || expectedKeyPoints.length === 0) {
      continue;
    }

    const key = normalizeQuestionKey(text);
    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    uniqueQuestions.push({
      text,
      topic,
      expectedKeyPoints,
    });
  }

  if (uniqueQuestions.length < expectedCount) {
    throw new AppError(
      `Expected ${expectedCount} unique questions from AI, received ${uniqueQuestions.length}.`,
      502
    );
  }

  return uniqueQuestions.slice(0, expectedCount).map((q, index) => ({
    order: index + 1,
    text: q.text,
    topic: q.topic,
    expectedKeyPoints: q.expectedKeyPoints,
  }));
};

export const generateInterviewQuestions = async ({
  jobRole,
  category,
  difficulty,
  totalQuestions,
}) => {
  const prompt = buildQuestionGenerationPrompt({
    jobRole,
    category,
    difficulty,
    totalQuestions,
  });

  return generateJsonFromGemini({
    prompt,
    systemInstruction: QUESTION_GENERATOR_SYSTEM_INSTRUCTION,
    validator: (parsed) => validateGeneratedQuestions(parsed, totalQuestions),
    maxRetries: 2,
    temperature: 0.7,
  });
};
