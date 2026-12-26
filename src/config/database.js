import mysql from 'mysql2/promise';
import { env } from './env.js';

// A connection pool reuses database connections instead of opening a new
// connection for every HTTP request.
export const db = mysql.createPool({
  host: env.database.host,
  port: env.database.port,
  user: env.database.user,
  password: env.database.password,
  database: env.database.name,
  waitForConnections: true,
  connectionLimit: env.database.connectionLimit,
  queueLimit: 0,
  enableKeepAlive: true,
  timezone: 'Z',
  supportBigNumbers: true,
  bigNumberStrings: true,
  dateStrings: false,
});

export async function testDatabaseConnection() {
  const [rows] = await db.execute('SELECT 1 AS connection_ok');
  return rows[0]?.connection_ok === 1;
}
