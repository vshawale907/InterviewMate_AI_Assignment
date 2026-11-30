import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    interview: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      required: [true, 'Interview reference is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    order: {
      type: Number,
      required: [true, 'Question order is required'],
      min: [1, 'Order must be at least 1'],
    },
    text: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    topic: {
      type: String,
      required: [true, 'Question topic is required'],
      trim: true,
    },
    expectedKeyPoints: {
      type: [String],
      required: [true, 'Expected key points are required'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one expected key point is required',
      },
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

questionSchema.index({ interview: 1, order: 1 }, { unique: true });

export const Question = mongoose.model('Question', questionSchema);
