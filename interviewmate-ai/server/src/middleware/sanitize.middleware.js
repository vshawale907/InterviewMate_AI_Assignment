const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively strip MongoDB operator keys ($-prefixed or containing dots)
 * and prototype-pollution keys in-place.
 */
const sanitizeObject = (value) => {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i += 1) {
      sanitizeObject(value[i]);
    }
    return value;
  }

  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      if (FORBIDDEN_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
        delete value[key];
      } else {
        sanitizeObject(value[key]);
      }
    }
  }

  return value;
};

export const mongoSanitizeMiddleware = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    sanitizeObject(req.query);
  }
  if (req.params && typeof req.params === 'object') {
    sanitizeObject(req.params);
  }
  next();
};
