import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app, initDb, db, TEST_USER } from '../helpers/testApp.js';

const getAuthToken = async () => {
  const res = await request(app)
    .post('/auth/login')
    .send({ email: TEST_USER.email, password: TEST_USER.password });
  return res.body.data?.tokens?.accessToken;
};

describe('Security', () => {
  let validToken;

  beforeAll(async () => {
    await initDb();
    validToken = await getAuthToken();
  }, 30000);

  afterAll(async () => {
    await db.destroy();
  });

  describe('Authentication bypass', () => {
    it('rejects missing Authorization header on /activities', async () => {
      const res = await request(app).get('/activities');
      expect(res.status).toBe(401);
      expect(res.body.code).toMatch(/AUTH/);
    });

    it('rejects malformed Bearer token', async () => {
      const res = await request(app)
        .get('/activities')
        .set('Authorization', 'Bearer');
      expect(res.status).toBe(401);
    });

    it('rejects invalid JWT', async () => {
      const res = await request(app)
        .get('/activities')
        .set('Authorization', 'Bearer invalid.jwt.here');
      expect(res.status).toBe(401);
    });

    it('rejects JWT signed with wrong secret', async () => {
      const badToken = jwt.sign(
        { sub: 'user-id', role: 'user' },
        'wrong-secret',
        { expiresIn: '15m' },
      );
      const res = await request(app)
        .get('/activities')
        .set('Authorization', `Bearer ${badToken}`);
      expect(res.status).toBe(401);
    });

    it('rejects expired access token', async () => {
      const config = (await import('../../src/config/env.js')).default;
      const expiredToken = jwt.sign(
        { sub: '00000000-0000-0000-0000-000000000002', role: 'user' },
        config.JWT_ACCESS_SECRET,
        { expiresIn: '-1h' },
      );
      const res = await request(app)
        .get('/activities')
        .set('Authorization', `Bearer ${expiredToken}`);
      expect(res.status).toBe(401);
    });
  });

  describe('Authorization / role escalation', () => {
    it('regular user cannot access another user activities by id', async () => {
      const createRes = await request(app)
        .post('/activities')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          type: 'steps',
          value: 100,
          unit: 'count',
          recordedAt: new Date().toISOString(),
        });
      const activityId = createRes.body.data.id;
      const forgedToken = jwt.sign(
        { sub: 'other-user-id', role: 'user' },
        (await import('../../src/config/env.js')).default.JWT_ACCESS_SECRET,
        { expiresIn: '15m' },
      );
      const res = await request(app)
        .get(`/activities/${activityId}`)
        .set('Authorization', `Bearer ${forgedToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('Input sanitization / injection', () => {
    it('rejects SQL-injection-like value in query (type)', async () => {
      const res = await request(app)
        .get("/activities?type=steps'; DROP TABLE activities;--")
        .set('Authorization', `Bearer ${validToken}`);
      expect(res.status).toBe(422);
    });

    it('rejects invalid activity type in POST body', async () => {
      const res = await request(app)
        .post('/activities')
        .set('Authorization', `Bearer ${validToken}`)
        .send({
          type: "<script>alert('xss')</script>",
          value: 1,
          unit: 'count',
          recordedAt: new Date().toISOString(),
        });
      expect(res.status).toBe(422);
    });
  });
});
