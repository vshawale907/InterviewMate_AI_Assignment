import mongoose from 'mongoose';

export const INTERVIEW_CATEGORIES = ['Technical', 'HR', 'DSA', 'DBMS', 'OOPS'];
export const INTERVIEW_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
export const INTERVIEW_STATUSES = ['created', 'in_progress', 'completed', 'evaluated'];
export const EVALUATION_STATUSES = ['idle', 'evaluating', 'completed', 'failed'];

const interviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    jobRole: {
      type: String,
      required: [true, 'Job role is required'],
      trim: true,
      minlength: [2, 'Job role must be at least 2 characters'],
      maxlength: [100, 'Job role must not exceed 100 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: INTERVIEW_CATEGORIES,
        message: `Category must be one of: ${INTERVIEW_CATEGORIES.join(', ')}`,
      },
    },
    difficulty: {
      type: String,
      required: [true, 'Difficulty is required'],
      enum: {
        values: INTERVIEW_DIFFICULTIES,
        message: `Difficulty must be one of: ${INTERVIEW_DIFFICULTIES.join(', ')}`,
      },
    },
    totalQuestions: {
      type: Number,
      required: [true, 'Total questions is required'],
      min: [3, 'Interview must have at least 3 questions'],
      max: [20, 'Interview cannot exceed 20 questions'],
    },
    timePerQuestion: {
      type: Number,
      required: [true, 'Time per question is required'],
      default: 120,
      min: [30, 'Time per question must be at least 30 seconds'],
      max: [600, 'Time per question cannot exceed 600 seconds'],
    },
    status: {
      type: String,
      enum: INTERVIEW_STATUSES,
      default: 'created',
    },
    evaluationStatus: {
      type: String,
      enum: EVALUATION_STATUSES,
      default: 'idle',
    },
    evaluationError: {
      type: String,
      default: '',
    },
    startedAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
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

interviewSchema.index({ user: 1, createdAt: -1 });
interviewSchema.index({ user: 1, status: 1 });
interviewSchema.index({ user: 1, category: 1 });
interviewSchema.index({ user: 1, difficulty: 1 });

export const Interview = mongoose.model('Interview', interviewSchema);
