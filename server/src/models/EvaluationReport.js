import mongoose from 'mongoose';

const criteriaBreakdownSchema = new mongoose.Schema(
  {
    technicalCorrectness: { type: Number, required: true, min: 0, max: 10 },
    relevance: { type: Number, required: true, min: 0, max: 10 },
    conceptualUnderstanding: { type: Number, required: true, min: 0, max: 10 },
    communication: { type: Number, required: true, min: 0, max: 10 },
  },
  { _id: false }
);

const questionEvaluationSchema = new mongoose.Schema(
  {
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: true,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
    },
    feedback: {
      type: String,
      required: true,
      trim: true,
    },
    idealAnswer: {
      type: String,
      required: true,
      trim: true,
    },
    strengths: {
      type: [String],
      default: [],
    },
    improvements: {
      type: [String],
      default: [],
    },
    criteriaBreakdown: {
      type: criteriaBreakdownSchema,
      required: true,
    },
  },
  { _id: false }
);

const evaluationReportSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: [true, 'Interview reference is required'],
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    criteriaScores: {
      type: criteriaBreakdownSchema,
      required: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    strengths: {
      type: [String],
      default: [],
    },
    weaknesses: {
      type: [String],
      default: [],
    },
    recommendedTopics: {
      type: [String],
      default: [],
    },
    questionEvaluations: {
      type: [questionEvaluationSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

evaluationReportSchema.index({ user: 1, createdAt: -1 });

export const EvaluationReport = mongoose.model('EvaluationReport', evaluationReportSchema);
