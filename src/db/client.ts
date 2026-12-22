import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { env } from '../config/env.js';
import * as schema from './schema/index.js';

export function createDbConnection(connectionString: string = env.DATABASE_URL) {
  const isServerless = Boolean(process.env.VERCEL);
  const isPooledHost =
    connectionString.includes('-pooler.') ||
    connectionString.includes('pgbouncer=true');

  const queryClient = postgres(connectionString, {
    max: isServerless ? 3 : 10,
    idle_timeout: 20,
    connect_timeout: 10,
    // Disable prepared statements for PgBouncer / Neon transaction poolers & serverless functions
    prepare: !(isServerless || isPooledHost),
  });

  const db = drizzle(queryClient, { schema });
  return { db, queryClient };
}

let singletonConnection: ReturnType<typeof createDbConnection> | null = null;

export function getDb() {
  if (!singletonConnection) {
    singletonConnection = createDbConnection();
  }
  return singletonConnection.db;
}

export async function closeDb(): Promise<void> {
  if (singletonConnection) {
    await singletonConnection.queryClient.end();
    singletonConnection = null;
  }
}
