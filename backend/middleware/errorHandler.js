const { IS_PROD } = require('../config/env');

class AppError extends Error {
  constructor(message, status = 400, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function notFound(req, res) {
  res.status(404).json({ success: false, message: 'Route not found.' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({ success: false, message: err.message, errors: err.errors });
  }
  if (err && err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ success: false, message: 'This record already exists (duplicate value).' });
  }
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Invalid JSON in request body.' });
  }
  console.error('[ERROR]', err);
  // Never show internal details (SQL, stack) to users in production.
  res.status(500).json({
    success: false,
    message: 'Something went wrong on the server.',
    ...(IS_PROD ? {} : { debug: String(err && err.message) }),
  });
}

module.exports = { AppError, asyncHandler, notFound, errorHandler };
