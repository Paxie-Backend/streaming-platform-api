import app from './app.js';
import { env } from './config/env.js';
import { db, testDatabaseConnection } from './config/database.js';

let server;

async function startServer() {
  try {
    const connected = await testDatabaseConnection();
    if (!connected) throw new Error('Database health check did not return the expected result.');

    console.log(`MySQL connected: ${env.database.name} at ${env.database.host}:${env.database.port}`);

    server = app.listen(env.port, () => {
      console.log(`API listening at http://localhost:${env.port}`);
      console.log(`Health check: http://localhost:${env.port}/api/health`);
    });
  } catch (error) {
    console.error('Failed to start the API:', error.message);
    await db.end();
    process.exitCode = 1;
  }
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await db.end();
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

await startServer();
