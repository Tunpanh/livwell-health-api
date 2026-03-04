import { db } from '../config/db.js';

export async function findByEmail(email) {
  return db('users').where({ email }).first();
}

export async function findById(id) {
  return db('users').where({ id }).first();
}

export async function createUser(user) {
  await db('users').insert(user);
  return findById(user.id);
}

