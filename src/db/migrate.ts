import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createDbConnection } from './client';

async function runMigrations(): Promise<void> {
  const migrationsDir = join(import.meta.dir, '../../drizzle/migrations');
  const files = (await readdir(migrationsDir))
    .filter((file) => file.endsWith('.sql'))
    .sort();

  const { queryClient } = createDbConnection();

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
