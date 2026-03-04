import request from 'supertest';
import express from 'express';
import errorHandler from '../../src/middleware/errorHandler.js';
import AppError from '../../src/utils/AppError.js';

describe('errorHandler middleware', () => {
  const app = express();
  app.get('/ok', (req, res) => res.json({ ok: true }));
  app.get('/app-error', (req, res, next) =>
    next(new AppError('Client mistake', 422, 'VALIDATION_ERROR', [])),
  );
  app.get('/generic', (req, res, next) => next(new Error('Something broke')));
  app.use(errorHandler);

  it('passes through successful responses', async () => {
    const res = await request(app).get('/ok');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('sends AppError as JSON with status and code', async () => {
    const res = await request(app).get('/app-error');
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      status: 'error',
      code: 'VALIDATION_ERROR',
      message: 'Client mistake',
      errors: [],
    });
  });

  it('sends 500 for generic Error', async () => {
    const res = await request(app).get('/generic');
    expect(res.status).toBe(500);
    expect(res.body.status).toBe('error');
    expect(res.body.code).toBe('INTERNAL_ERROR');
  });
});
