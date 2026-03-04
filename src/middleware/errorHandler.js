import logger from '../utils/logger.js';
import AppError from '../utils/AppError.js';

// eslint-disable-next-line no-unused-vars
export default function errorHandler(err, req, res, next) {
  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;
  const code = isAppError ? err.code : 'INTERNAL_ERROR';
  const message =
    err.message || (statusCode === 500 ? 'Internal server error' : 'Error');

  if (!isAppError) {
    logger.error({ err }, 'Unhandled error');
  } else if (statusCode >= 500) {
    logger.error({ err }, 'App error');
  } else {
    logger.warn({ err }, 'Client error');
  }

  res.status(statusCode).json({
    status: 'error',
    code,
    message,
    errors: err.details || undefined,
  });
}

