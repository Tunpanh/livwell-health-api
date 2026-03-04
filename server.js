import { createServer } from 'http';
import app from './src/app.js';
import { initDb } from './src/config/db.js';
import config from './src/config/env.js';
import logger from './src/utils/logger.js';

const { PORT } = config;

async function start() {
  try {
    await initDb();
    const server = createServer(app);
    server.listen(PORT, () => {
      logger.info({ port: PORT }, 'Livwell Health API listening');
    });
  } catch (err) {
    logger.error({ err }, 'Failed to start server');
    process.exit(1);
  }
}

if (process.env.NODE_ENV !== 'test') {
  start();
}

export default start;

