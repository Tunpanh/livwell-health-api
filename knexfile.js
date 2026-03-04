// Knex configuration for Livwell Health API
// Used primarily by src/config/db.js; can also be used with the Knex CLI.

import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';

function resolveDbFile(defaultFile) {
  const file = process.env.DB_FILE || defaultFile;
  // Resolve relative to project root (cwd)
  return path.resolve(process.cwd(), file);
}

const shared = {
  client: 'sqlite3',
  useNullAsDefault: true,
  pool: {
    min: 1,
    max: 5,
    afterCreate: (conn, done) => {
      conn.run('PRAGMA foreign_keys = ON', done);
    },
  },
  migrations: {
    directory: path.resolve(process.cwd(), 'migrations'),
  },
  seeds: {
    directory: path.resolve(process.cwd(), 'seeds'),
  },
};

const config = {
  development: {
    ...shared,
    connection: {
      filename: resolveDbFile('./data/livwell.sqlite3'),
    },
  },
  test: {
    ...shared,
    connection: {
      filename: resolveDbFile('./data/livwell_test.sqlite3'),
    },
  },
  production: {
    ...shared,
    connection: {
      filename: resolveDbFile('./data/livwell.sqlite3'),
    },
  },
};

export default config[NODE_ENV] || config.development;

