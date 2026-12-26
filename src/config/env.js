import dotenv from 'dotenv';

dotenv.config();

function readRequired(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Environment variable ${name} is required.`);
  }
  return value;
}

const port = Number(readRequired('PORT', '3000'));
const dbPort = Number(readRequired('DB_PORT', '3306'));
const connectionLimit = Number(readRequired('DB_CONNECTION_LIMIT', '10'));

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}
if (!Number.isInteger(dbPort) || dbPort < 1 || dbPort > 65535) {
  throw new Error('DB_PORT must be an integer between 1 and 65535.');
}
if (!Number.isInteger(connectionLimit) || connectionLimit < 1) {
  throw new Error('DB_CONNECTION_LIMIT must be a positive integer.');
}

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port,
  database: {
    host: readRequired('DB_HOST', 'localhost'),
    port: dbPort,
    user: readRequired('DB_USER', 'root'),
    password: process.env.DB_PASSWORD ?? '',
    name: readRequired('DB_NAME', 'streaming_platform'),
    connectionLimit,
  },
});
