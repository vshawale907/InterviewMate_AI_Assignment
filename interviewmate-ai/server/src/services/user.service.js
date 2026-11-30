import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { formatUserResponse } from './auth.service.js';

const ALLOWED_PROFILE_FIELDS = ['name', 'targetRole', 'experienceLevel', 'bio', 'avatar'];

export const updateUserProfile = async (userId, payload) => {
  const updates = {};

  for (const field of ALLOWED_PROFILE_FIELDS) {
    if (payload[field] !== undefined) {
      updates[field] = payload[field];
    }
  }

  const updatedUser = await User.findByIdAndUpdate(userId, updates, {
    new: true,
    runValidators: true,
  });

  if (!updatedUser) {
    throw new AppError('User not found', 404);
  }

  return formatUserResponse(updatedUser);
};

export const changeUserPassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select('+password');

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 401);
  }

  user.password = newPassword;
  await user.save();
};
