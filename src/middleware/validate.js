import { validationResult } from 'express-validator';
import AppError from '../utils/AppError.js';

export default function validate(req, res, next) {
  const errors = validationResult(req);
  if (errors.isEmpty()) {
    return next();
  }

  const formatted = errors.array().map((e) => ({
    field: e.param,
    message: e.msg,
    value: e.value,
  }));

  return next(
    new AppError('Validation failed', 422, 'VALIDATION_ERROR', formatted),
  );
}

