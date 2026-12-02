import mongoose from 'mongoose';
import { EvaluationReport } from '../models/EvaluationReport.js';
import { Interview } from '../models/Interview.js';

/**
 * Get performance analytics overview for a user.
 */
export async function getAnalyticsOverview(userId) {
  const uid = new mongoose.Types.ObjectId(userId);

  // 1. Score over time (all evaluations, sorted chronologically)
  const scoreOverTime = await EvaluationReport.aggregate([
    { $match: { user: uid } },
    { $sort: { createdAt: 1 } },
    {
      $lookup: {
        from: 'interviews',
        localField: 'interview',
        foreignField: '_id',
        as: 'interview',
      },
    },
    { $unwind: '$interview' },
    {
      $project: {
        date: '$createdAt',
        score: '$overallScore',
        jobRole: '$interview.jobRole',
        category: '$interview.category',
        difficulty: '$interview.difficulty',
        _id: 0,
      },
    },
  ]);

  // 2. Category-wise performance
  const categoryPerformance = await EvaluationReport.aggregate([
    { $match: { user: uid } },
    {
      $lookup: {
        from: 'interviews',
        localField: 'interview',
        foreignField: '_id',
        as: 'interview',
      },
    },
    { $unwind: '$interview' },
    {
      $group: {
        _id: '$interview.category',
        avgScore: { $avg: '$overallScore' },
        count: { $sum: 1 },
        avgTechnical: { $avg: '$criteriaScores.technicalCorrectness' },
        avgRelevance: { $avg: '$criteriaScores.relevance' },
        avgConceptual: { $avg: '$criteriaScores.conceptualUnderstanding' },
        avgCommunication: { $avg: '$criteriaScores.communication' },
      },
    },
    {
      $project: {
        category: '$_id',
        avgScore: { $round: ['$avgScore', 1] },
        count: 1,
        avgTechnical: { $round: ['$avgTechnical', 1] },
        avgRelevance: { $round: ['$avgRelevance', 1] },
        avgConceptual: { $round: ['$avgConceptual', 1] },
        avgCommunication: { $round: ['$avgCommunication', 1] },
        _id: 0,
      },
    },
    { $sort: { avgScore: -1 } },
  ]);

  // 3. Topic-wise performance (from questionEvaluations joined with questions and interviews)
  const topicPerformance = await EvaluationReport.aggregate([
    { $match: { user: uid } },
    {
      $lookup: {
        from: 'interviews',
        localField: 'interview',
        foreignField: '_id',
        as: 'interviewDoc',
      },
    },
    { $unwind: { path: '$interviewDoc', preserveNullAndEmptyArrays: true } },
    { $unwind: '$questionEvaluations' },
    {
      $lookup: {
        from: 'questions',
        localField: 'questionEvaluations.question',
        foreignField: '_id',
        as: 'questionDoc',
      },
    },
    { $unwind: { path: '$questionDoc', preserveNullAndEmptyArrays: true } },
    {
      $group: {
        _id: { $ifNull: ['$questionDoc.topic', 'General'] },
        avgScore: { $avg: '$questionEvaluations.score' },
        count: { $sum: 1 },
        category: { $first: '$interviewDoc.category' },
      },
    },
    {
      $project: {
        topic: '$_id',
        avgScore: { $round: ['$avgScore', 1] },
        count: 1,
        category: { $ifNull: ['$category', 'Technical'] },
        _id: 0,
      },
    },
    { $sort: { avgScore: -1 } },
  ]);

  // 4. Completion statistics (created, in_progress, completed, evaluated)
  const completionAgg = await Interview.aggregate([
    { $match: { user: uid } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
    {
      $project: {
        status: '$_id',
        count: 1,
        _id: 0,
      },
    },
  ]);

  const completionMap = {
    created: 0,
    in_progress: 0,
    completed: 0,
    evaluated: 0,
  };
  completionAgg.forEach(({ status, count }) => {
    if (status in completionMap) completionMap[status] = count;
  });

  const completionSummary = {
    ...completionMap,
    total:
      completionMap.created +
      completionMap.in_progress +
      completionMap.completed +
      completionMap.evaluated,
    started:
      completionMap.in_progress + completionMap.completed + completionMap.evaluated,
    completedTotal: completionMap.completed + completionMap.evaluated,
    evaluatedTotal: completionMap.evaluated,
  };

  // 5. Weak areas: lowest-scoring topics (sorted ascending by avgScore, tie-broken by higher count)
  const weakAreas = [...topicPerformance]
    .sort((a, b) => a.avgScore - b.avgScore || b.count - a.count)
    .slice(0, 5);

  // 6. Criteria averages across all reports
  const criteriaAvg = await EvaluationReport.aggregate([
    { $match: { user: uid } },
    {
      $group: {
        _id: null,
        technicalCorrectness: { $avg: '$criteriaScores.technicalCorrectness' },
        relevance: { $avg: '$criteriaScores.relevance' },
        conceptualUnderstanding: { $avg: '$criteriaScores.conceptualUnderstanding' },
        communication: { $avg: '$criteriaScores.communication' },
      },
    },
    {
      $project: {
        _id: 0,
        technicalCorrectness: { $round: ['$technicalCorrectness', 1] },
        relevance: { $round: ['$relevance', 1] },
        conceptualUnderstanding: { $round: ['$conceptualUnderstanding', 1] },
        communication: { $round: ['$communication', 1] },
      },
    },
  ]);

  return {
    scoreOverTime,
    categoryPerformance,
    topicPerformance,
    completionStats: completionSummary,
    weakAreas,
    criteriaAverages: criteriaAvg[0] || null,
  };
}
