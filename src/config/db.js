import fs from 'node:fs';
import path from 'node:path';
import knex from 'knex';
import config from './env.js';
import logger from '../utils/logger.js';
import knexConfig from '../../knexfile.js';

const dbFilePath = path.resolve(process.cwd(), config.DB_FILE);
const dbDir = path.dirname(dbFilePath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = knex(knexConfig);

export async function initDb() {
  try {
    logger.info({ dbFilePath }, 'Initializing database and running migrations');
    await db.raw('select 1 as healthcheck');
    await db.migrate.latest();
    if (config.NODE_ENV !== 'production') {
      await db.seed.run();
    }
    logger.info('Database ready');
  } catch (err) {
    logger.error({ err }, 'Failed to initialize database');
    throw err;
  }
}

