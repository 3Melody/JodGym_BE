import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle/migrations',
  dbCredentials: {
    url:
      process.env.DATABASE_URL ??
      'postgresql://jodgym:jodgym_dev_secret@localhost:5432/jodgym',
  },
  strict: true,
  verbose: true,
});
