const bcrypt = require('bcryptjs');

const TEST_PASSWORD = 'Password123!';
const passwordHash = bcrypt.hashSync(TEST_PASSWORD, 12);

/**
 * Seed initial users and activities for development/testing.
 * Login: admin@example.com / user@example.com with password Password123!
 * @param {import('knex')} knex
 */
exports.seed = async function seed(knex) {
  await knex('activities').del();
  await knex('users').del();

  const now = new Date().toISOString();

  const adminId = '00000000-0000-0000-0000-000000000001';
  const userId = '00000000-0000-0000-0000-000000000002';

  await knex('users').insert([
    {
      id: adminId,
      email: 'admin@example.com',
      password_hash: passwordHash,
      role: 'admin',
      full_name: 'Admin User',
      created_at: now,
      updated_at: now,
    },
    {
      id: userId,
      email: 'user@example.com',
      password_hash: passwordHash,
      role: 'user',
      full_name: 'Normal User',
      created_at: now,
      updated_at: now,
    },
  ]);

  await knex('activities').insert([
    {
      id: '10000000-0000-0000-0000-000000000001',
      user_id: userId,
      type: 'steps',
      value: 8000,
      unit: 'count',
      metadata: null,
      recorded_at: now,
      created_at: now,
      updated_at: now,
    },
  ]);
};

