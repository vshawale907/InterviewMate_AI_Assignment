import { env } from '../config/env.js';
import { sendError } from '../utils/apiResponse.js';

export const notFoundHandler = (req, res) => {
  return sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};

export const errorHandler = (err, _req, res, _next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let data = err.data ?? null;

  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message =
      duplicateField === 'email'
        ? 'An account with that email already exists'
        : `Duplicate value for ${duplicateField}`;
    data = null;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = 'Validation failed';
    data = { errors };
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    data = null;
  }

  if (env.nodeEnv === 'development' && statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  return sendError(res, statusCode, message, data);
};
