import { env } from '../src/config/env.js';
import { closeDb } from '../src/db/client.js';
import app from '../src/index.js';

const server = Bun.serve({
  port: env.PORT,
  fetch: app.fetch,
});

console.info(`[jodgym-be] Hono server listening on http://localhost:${server.port}`);

const shutdown = async (signal: string) => {
  console.info(`[jodgym-be] Received ${signal}, shutting down gracefully...`);
  await server.stop();
  await closeDb();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
