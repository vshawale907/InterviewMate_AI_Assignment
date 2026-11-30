import mongoose from 'mongoose';
import { EvaluationReport } from '../models/EvaluationReport.js';
import { Interview } from '../models/Interview.js';

/**
 * Get dashboard statistics for a user.
 * Returns totals, avg/best score, recent 5 interviews, category-wise averages, and score trend.
 */
export async function getDashboardStats(userId) {
  const uid = new mongoose.Types.ObjectId(userId);

  // 1. Counts: total, completed (completed + evaluated), evaluated
  const countAgg = await Interview.aggregate([
    { $match: { user: uid } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        completed: {
          $sum: { $cond: [{ $in: ['$status', ['completed', 'evaluated']] }, 1, 0] },
        },
        evaluated: {
          $sum: { $cond: [{ $eq: ['$status', 'evaluated'] }, 1, 0] },
        },
      },
    },
  ]);

  const counts = countAgg[0] || { total: 0, completed: 0, evaluated: 0 };

  // 2. Score stats: average and best overallScore from EvaluationReport
  const scoreAgg = await EvaluationReport.aggregate([
    { $match: { user: uid } },
    {
      $group: {
        _id: null,
        avgScore: { $avg: '$overallScore' },
        bestScore: { $max: '$overallScore' },
      },
    },
  ]);

  const scores = scoreAgg[0] || { avgScore: null, bestScore: null };

  // 3. Recent 5 interviews with score joined from EvaluationReport
  const recent = await Interview.aggregate([
    { $match: { user: uid } },
    { $sort: { updatedAt: -1, createdAt: -1 } },
    { $limit: 5 },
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
      $project: {
        _id: 1,
        jobRole: 1,
        category: 1,
        difficulty: 1,
        status: 1,
        totalQuestions: 1,
        updatedAt: 1,
        createdAt: 1,
        completedAt: 1,
        overallScore: { $ifNull: ['$report.overallScore', null] },
      },
    },
  ]);

  // 4. Skill / category-wise average scores
  const categoryAgg = await EvaluationReport.aggregate([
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
      },
    },
    { $sort: { avgScore: -1 } },
    {
      $project: {
        category: '$_id',
        avgScore: { $round: ['$avgScore', 1] },
        count: 1,
        _id: 0,
      },
    },
  ]);

  // 5. Score trend (latest 10 evaluations ordered chronologically)
  const trendAgg = await EvaluationReport.aggregate([
    { $match: { user: uid } },
    { $sort: { createdAt: -1 } },
    { $limit: 10 },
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
        _id: 0,
      },
    },
  ]);

  return {
    totalInterviews: counts.total,
    completedInterviews: counts.completed,
    evaluatedInterviews: counts.evaluated,
    averageScore: scores.avgScore !== null ? Math.round(scores.avgScore * 10) / 10 : null,
    bestScore: scores.bestScore,
    recentInterviews: recent,
    categoryPerformance: categoryAgg,
    scoreTrend: trendAgg,
  };
}
