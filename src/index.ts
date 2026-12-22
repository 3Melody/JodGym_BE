import { createApp } from './app';
import { env } from './config/env';
import { closeDb } from './db/client';

const app = createApp();

if (import.meta.main && !process.env.VERCEL) {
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
}

export default app;
