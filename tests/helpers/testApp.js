import app from '../../src/app.js';
import { initDb, db } from '../../src/config/db.js';

export { app, initDb, db };

export const TEST_USER = {
  email: 'user@example.com',
  password: 'Password123!',
};

export const TEST_ADMIN = {
  email: 'admin@example.com',
  password: 'Password123!',
};
