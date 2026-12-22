import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8787),
  DATABASE_URL: z
    .string()
    .url()
    .default('postgresql://jodgym:jodgym_dev_secret@localhost:5432/jodgym'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32, 'JWT_ACCESS_SECRET must be at least 32 characters')
    .default('dev-only-jodgym-jwt-secret-key-at-least-32-chars'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,capacitor://localhost,http://localhost'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  APPLE_BUNDLE_ID: z.string().default('com.jodgym.app'),
});

export type AppEnv = z.infer<typeof envSchema>;

export function loadEnv(rawEnv: Record<string, string | undefined> = process.env): AppEnv {
  const normalizedEnv = {
    ...rawEnv,
    DATABASE_URL:
      rawEnv.DATABASE_URL ||
      rawEnv.POSTGRES_URL ||
      rawEnv.DATABASE_URL_UNPOOLED ||
      rawEnv.POSTGRES_URL_NON_POOLING,
  };
  const parsed = envSchema.safeParse(normalizedEnv);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }

  if (
    parsed.data.NODE_ENV === 'production' &&
    parsed.data.JWT_ACCESS_SECRET.startsWith('dev-only-')
  ) {
    throw new Error('Production requires an explicit strong JWT_ACCESS_SECRET');
  }

  return parsed.data;
}

export const env = loadEnv();
