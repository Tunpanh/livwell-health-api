import request from 'supertest';
import express from 'express';
import { body } from 'express-validator';
import validate from '../../src/middleware/validate.js';
import AppError from '../../src/utils/AppError.js';

const errorHandler = (err, req, res, next) => {
  res.status(err.statusCode || 500).json({
    status: 'error',
    code: err.code,
    message: err.message,
    errors: err.details,
  });
};

describe('validate middleware', () => {
  const app = express();
  app.use(express.json());
  app.post(
    '/test',
    body('email').isEmail().withMessage('Invalid email'),
    body('age').isInt({ min: 0 }).withMessage('Age must be non-negative'),
    validate,
    (req, res) => res.json({ ok: true }),
  );
  app.use(errorHandler);

  it('calls next when validation passes', async () => {
    const res = await request(app)
      .post('/test')
      .send({ email: 'a@b.com', age: 25 });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('returns 422 with formatted errors when validation fails', async () => {
    const res = await request(app)
      .post('/test')
      .send({ email: 'not-an-email', age: -1 });
    expect(res.status).toBe(422);
    expect(res.body.status).toBe('error');
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
});
