import { z } from 'zod';

const DEFAULT_DEV_JWT_SECRET = 'dev-only-jodgym-jwt-secret-key-at-least-32-chars';

function cleanEnvValue(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim().replace(/^["']|["']$/g, '').trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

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
    .default(DEFAULT_DEV_JWT_SECRET),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,capacitor://localhost,http://localhost'),
  GOOGLE_CLIENT_ID: z.string().optional(),
  APPLE_BUNDLE_ID: z.string().default('com.jodgym.app'),
});

export type AppEnv = z.infer<typeof envSchema>;

function normalizeRawEnv(
  rawEnv: Record<string, string | undefined>,
): Record<string, string | undefined> {
  return {
    ...rawEnv,
    DATABASE_URL:
      cleanEnvValue(rawEnv.DATABASE_URL) ??
      cleanEnvValue(rawEnv.POSTGRES_URL) ??
      cleanEnvValue(rawEnv.DATABASE_URL_UNPOOLED) ??
      cleanEnvValue(rawEnv.POSTGRES_URL_NON_POOLING),
    JWT_ACCESS_SECRET: cleanEnvValue(rawEnv.JWT_ACCESS_SECRET),
    CORS_ORIGINS: cleanEnvValue(rawEnv.CORS_ORIGINS),
    GOOGLE_CLIENT_ID: cleanEnvValue(rawEnv.GOOGLE_CLIENT_ID),
    APPLE_BUNDLE_ID: cleanEnvValue(rawEnv.APPLE_BUNDLE_ID),
  };
}

export function loadEnv(rawEnv: Record<string, string | undefined> = process.env): AppEnv {
  const parsed = envSchema.safeParse(normalizeRawEnv(rawEnv));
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

export interface EnvRuntimeStatus {
  hasDatabaseUrl: boolean;
  hasCustomJwtSecret: boolean;
  warning: string | null;
}

function loadSafeRuntimeEnv(): { env: AppEnv; status: EnvRuntimeStatus } {
  const normalized = normalizeRawEnv(process.env);
  const hasDatabaseUrl = Boolean(normalized.DATABASE_URL);
  const hasCustomJwtSecret = Boolean(
    normalized.JWT_ACCESS_SECRET &&
      normalized.JWT_ACCESS_SECRET.length >= 32 &&
      !normalized.JWT_ACCESS_SECRET.startsWith('dev-only-'),
  );

  try {
    return {
      env: loadEnv(process.env),
      status: { hasDatabaseUrl, hasCustomJwtSecret, warning: null },
    };
  } catch (err) {
    const warning =
      err instanceof Error ? err.message : 'Invalid environment configuration';
    console.warn(`[env] Non-fatal boot warning: ${warning}`);

    const fallback = envSchema.parse({
      NODE_ENV: 'development',
      PORT: normalized.PORT,
      DATABASE_URL:
        normalized.DATABASE_URL && /^postgres(ql)?:\/\//i.test(normalized.DATABASE_URL)
          ? normalized.DATABASE_URL
          : undefined,
      JWT_ACCESS_SECRET:
        normalized.JWT_ACCESS_SECRET && normalized.JWT_ACCESS_SECRET.length >= 32
          ? normalized.JWT_ACCESS_SECRET
          : DEFAULT_DEV_JWT_SECRET,
      CORS_ORIGINS: normalized.CORS_ORIGINS,
      GOOGLE_CLIENT_ID: normalized.GOOGLE_CLIENT_ID,
      APPLE_BUNDLE_ID: normalized.APPLE_BUNDLE_ID,
    });

    return {
      env: fallback,
      status: { hasDatabaseUrl, hasCustomJwtSecret, warning },
    };
  }
}

const runtimeBoot = loadSafeRuntimeEnv();
export const env = runtimeBoot.env;
export const envStatus = runtimeBoot.status;
