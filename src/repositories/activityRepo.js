import { db } from '../config/db.js';

export async function createActivity(activity) {
  await db('activities').insert(activity);
  return findById(activity.id);
}

export async function findById(id) {
  return db('activities').where({ id }).first();
}

export async function deleteById(id) {
  return db('activities').where({ id }).del();
}

export async function listForUser({ userId, type, limit = 50, offset = 0 }) {
  const query = db('activities')
    .where({ user_id: userId })
    .orderBy('recorded_at', 'desc')
    .limit(limit)
    .offset(offset);

  if (type) {
    query.andWhere({ type });
  }

  return query;
}

