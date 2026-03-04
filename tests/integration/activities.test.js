import request from 'supertest';
import { app, initDb, db, TEST_USER, TEST_ADMIN } from '../helpers/testApp.js';

const getAuthToken = async (email, password) => {
  const res = await request(app)
    .post('/auth/login')
    .send({ email, password });
  return res.body.data?.tokens?.accessToken;
};

describe('Activities API', () => {
  let userToken;
  let adminToken;

  beforeAll(async () => {
    await initDb();
    userToken = await getAuthToken(TEST_USER.email, TEST_USER.password);
    adminToken = await getAuthToken(TEST_ADMIN.email, TEST_ADMIN.password);
  }, 30000);

  afterAll(async () => {
    await db.destroy();
  });

  describe('POST /activities', () => {
    it('returns 201 and activity when valid', async () => {
      const res = await request(app)
        .post('/activities')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'steps',
          value: 10000,
          unit: 'count',
          recordedAt: new Date().toISOString(),
        });
      expect(res.status).toBe(201);
      expect(res.body.data).toMatchObject({
        type: 'steps',
        value: 10000,
        unit: 'count',
      });
      expect(res.body.data.id).toBeTruthy();
      expect(res.body.data.userId).toBeTruthy();
    });

    it('returns 401 without token', async () => {
      const res = await request(app)
        .post('/activities')
        .send({
          type: 'steps',
          value: 5000,
          unit: 'count',
          recordedAt: new Date().toISOString(),
        });
      expect(res.status).toBe(401);
    });

    it('returns 422 for invalid type or value', async () => {
      const res = await request(app)
        .post('/activities')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'invalid',
          value: -1,
          unit: 'count',
          recordedAt: new Date().toISOString(),
        });
      expect(res.status).toBe(422);
    });
  });

  describe('GET /activities', () => {
    it('returns 200 and list for authenticated user', async () => {
      const res = await request(app)
        .get('/activities')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('allows admin to filter by userId', async () => {
      const res = await request(app)
        .get('/activities?userId=00000000-0000-0000-0000-000000000002')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  describe('GET /activities/:id', () => {
    it('returns 200 and activity when user owns it', async () => {
      const createRes = await request(app)
        .post('/activities')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'sleep',
          value: 7,
          unit: 'hours',
          recordedAt: new Date().toISOString(),
        });
      const id = createRes.body.data.id;
      const res = await request(app)
        .get(`/activities/${id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(id);
      expect(res.body.data.type).toBe('sleep');
    });

    it('returns 404 for non-existent id', async () => {
      const res = await request(app)
        .get('/activities/00000000-0000-0000-0000-000000000099')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(404);
    });

    it('returns 403 when user tries to access another user activity', async () => {
      const createRes = await request(app)
        .post('/activities')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'steps',
          value: 1,
          unit: 'count',
          recordedAt: new Date().toISOString(),
        });
      const id = createRes.body.data.id;
      await request(app)
        .post('/auth/register')
        .send({
          email: 'other@example.com',
          password: 'OtherPass123!',
          fullName: 'Other User',
        });
      const loginRes = await request(app)
        .post('/auth/login')
        .send({ email: 'other@example.com', password: 'OtherPass123!' });
      const otherUserToken = loginRes.body.data?.tokens?.accessToken;
      const res = await request(app)
        .get(`/activities/${id}`)
        .set('Authorization', `Bearer ${otherUserToken}`);
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /activities/:id', () => {
    it('returns 204 when user deletes own activity', async () => {
      const createRes = await request(app)
        .post('/activities')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          type: 'exercise',
          value: 30,
          unit: 'minutes',
          recordedAt: new Date().toISOString(),
        });
      const id = createRes.body.data.id;
      const res = await request(app)
        .delete(`/activities/${id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(204);
      const getRes = await request(app)
        .get(`/activities/${id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(getRes.status).toBe(404);
    });

    it('returns 404 for non-existent id', async () => {
      const res = await request(app)
        .delete('/activities/00000000-0000-0000-0000-000000000099')
        .set('Authorization', `Bearer ${userToken}`);
      expect(res.status).toBe(404);
    });
  });
});
