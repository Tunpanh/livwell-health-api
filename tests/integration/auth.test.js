import request from 'supertest';
import { app, initDb, db, TEST_USER, TEST_ADMIN } from '../helpers/testApp.js';

describe('Auth API', () => {
  beforeAll(async () => {
    await initDb();
  }, 30000);

  afterAll(async () => {
    await db.destroy();
  });

  describe('POST /auth/register', () => {
    it('returns 201 and tokens for valid payload', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'newuser@example.com',
          password: 'SecurePass123!',
          fullName: 'New User',
        });
      expect(res.status).toBe(201);
      expect(res.body.status).toBe('success');
      expect(res.body.data.user).toMatchObject({
        email: 'newuser@example.com',
        role: 'user',
        fullName: 'New User',
      });
      expect(res.body.data.tokens.accessToken).toBeTruthy();
      expect(res.body.data.tokens.refreshToken).toBeTruthy();
    });

    it('returns 409 when email already registered', async () => {
      await request(app)
        .post('/auth/register')
        .send({
          email: 'dup@example.com',
          password: 'Pass123!',
          fullName: 'First',
        });
      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'dup@example.com',
          password: 'Other123!',
          fullName: 'Second',
        });
      expect(res.status).toBe(409);
      expect(res.body.code).toBe('EMAIL_IN_USE');
    });

    it('returns 422 for invalid email or short password', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'not-an-email',
          password: 'short',
          fullName: 'X',
        });
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /auth/login', () => {
    it('returns 200 and tokens for seed user', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: TEST_USER.email, password: TEST_USER.password });
      expect(res.status).toBe(200);
      expect(res.body.data.tokens.accessToken).toBeTruthy();
      expect(res.body.data.user.email).toBe(TEST_USER.email);
    });

    it('returns 401 for wrong password', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: TEST_USER.email, password: 'WrongPass1!' });
      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('returns 401 for unknown email', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'nobody@example.com', password: 'Any1!' });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /auth/refresh', () => {
    it('returns new tokens with valid refresh token', async () => {
      const loginRes = await request(app)
        .post('/auth/login')
        .send({ email: TEST_USER.email, password: TEST_USER.password });
      const refreshToken = loginRes.body.data.tokens.refreshToken;
      const res = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken });
      expect(res.status).toBe(200);
      expect(res.body.data.tokens.accessToken).toBeTruthy();
      expect(res.body.data.tokens.refreshToken).toBeTruthy();
    });

    it('returns 401 for invalid refresh token', async () => {
      const res = await request(app)
        .post('/auth/refresh')
        .send({ refreshToken: 'invalid.jwt.here' });
      expect(res.status).toBe(401);
    });
  });
});
