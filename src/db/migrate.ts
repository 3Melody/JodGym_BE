import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import postgres from 'postgres';
import { env } from '../config/env.js';

async function runMigrations(): Promise<void> {
  const migrationsDir = join(import.meta.dir, '../../drizzle/migrations');
  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  // Single dedicated connection (max: 1) so BEGIN...COMMIT SQL migration scripts run cleanly
  const queryClient = postgres(env.DATABASE_URL, {
    max: 1,
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: false,
  });

  try {
    for (const file of files) {
      const fullPath = join(migrationsDir, file);
      const sqlContent = await readFile(fullPath, 'utf8');
      console.info(`[migrate] Applying ${file}...`);
      await queryClient.unsafe(sqlContent);
      console.info(`[migrate] Applied ${file} successfully.`);
    }
  } finally {
    await queryClient.end();
  }
}

if (import.meta.main) {
  runMigrations().catch((err) => {
    console.error('[migrate] Migration failed:', err);
    process.exit(1);
  });
}
