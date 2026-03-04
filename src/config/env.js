import dotenv from 'dotenv';

dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';

function int(value, fallback) {
  const n = parseInt(value, 10);
  // eslint-disable-next-line no-restricted-globals
  return Number.isNaN(n) ? fallback : n;
}

let dbFile = process.env.DB_FILE;
if (!dbFile) {
  dbFile =
    NODE_ENV === 'test' ? './data/livwell_test.sqlite3' : './data/livwell.sqlite3';
}

const config = Object.freeze({
  NODE_ENV,
  PORT: int(process.env.PORT, 3000),
  DB_FILE: dbFile,
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET || 'dev-access-secret-change-me',
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET || 'dev-refresh-secret-change-me',
  HEALTH_DATA_ENCRYPTION_PASSPHRASE:
    process.env.HEALTH_DATA_ENCRYPTION_PASSPHRASE ||
    'dev-health-passphrase-change-me',
  DATA_REGION: process.env.DATA_REGION || 'vn-ho-chi-minh',
});

export default config;

