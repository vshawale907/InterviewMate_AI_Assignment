import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: [true, 'Interview reference is required'],
      index: true,
    },
    question: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Question',
      required: [true, 'Question reference is required'],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    answerText: {
      type: String,
      trim: true,
      maxlength: [10000, 'Answer text must not exceed 10000 characters'],
      default: '',
    },
    timeTaken: {
      type: Number,
      default: 0,
      min: [0, 'Time taken cannot be negative'],
    },
    skipped: {
      type: Boolean,
      default: false,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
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

answerSchema.index({ interview: 1, question: 1 }, { unique: true });

export const Answer = mongoose.model('Answer', answerSchema);
