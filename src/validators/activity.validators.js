import { body, param, query } from 'express-validator';

const ACTIVITY_TYPES = ['steps', 'exercise', 'sleep'];

export const createActivityValidators = [
  body('type')
    .isString()
    .isIn(ACTIVITY_TYPES)
    .withMessage(`type must be one of ${ACTIVITY_TYPES.join(', ')}`),
  body('value')
    .isFloat({ gt: 0 })
    .withMessage('value must be a positive number')
    .custom((value, { req }) => {
      const type = req.body.type;
      if (type === 'steps' && value > 200000) {
        throw new Error('steps value is unrealistically high');
      }
      if (type === 'exercise' && value > 1440) {
        throw new Error('exercise minutes cannot exceed 1440 per day');
      }
      if (type === 'sleep' && value > 24) {
        throw new Error('sleep hours cannot exceed 24 per day');
      }
      return true;
    }),
  body('unit')
    .isString()
    .isIn(['count', 'minutes', 'hours'])
    .withMessage('unit must be count, minutes, or hours'),
  body('recordedAt')
    .isISO8601()
    .withMessage('recordedAt must be a valid ISO8601 datetime')
    .custom((value) => {
      const date = new Date(value);
      const now = new Date();
      if (date.getTime() > now.getTime()) {
        throw new Error('recordedAt cannot be in the future');
      }
      const oneYearAgo = new Date();
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
      if (date.getTime() < oneYearAgo.getTime()) {
        throw new Error('recordedAt cannot be older than 1 year');
      }
      return true;
    }),
  body('metadata')
    .optional()
    .isObject()
    .withMessage('metadata must be an object'),
];

export const listActivitiesValidators = [
  query('userId').optional().isString().isLength({ min: 10, max: 64 }),
  query('type')
    .optional()
    .isIn(ACTIVITY_TYPES)
    .withMessage(`type must be one of ${ACTIVITY_TYPES.join(', ')}`),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .toInt(),
  query('offset')
    .optional()
    .isInt({ min: 0, max: 1000 })
    .toInt(),
];

export const idParamValidator = [
  param('id').isString().isLength({ min: 10, max: 64 }).withMessage('Invalid id'),
];

