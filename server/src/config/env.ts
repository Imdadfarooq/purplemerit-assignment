import 'dotenv/config';
import { z } from 'zod';

// On Vercel (and similar serverless hosts) only /tmp is writable.
const writableRoot = process.env.VERCEL ? '/tmp' : '.';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().min(8).default('dev-access-secret-change-me'),
  JWT_REFRESH_SECRET: z.string().min(8).default('dev-refresh-secret-change-me'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
  DATA_FILE: z.string().default(`${writableRoot}/data/db.json`),
  UPLOAD_DIR: z.string().default(`${writableRoot}/uploads`),
  EXPOSE_DEV_SECRETS: z
    .string()
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

// Trim values: stray spaces/newlines pasted into hosting dashboards must not break startup.
const trimmedEnv = Object.fromEntries(
  Object.entries(process.env).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]),
);
const parsed = schema.safeParse(trimmedEnv);
if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error('Invalid environment configuration', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

if (raw.NODE_ENV === 'production' && raw.JWT_ACCESS_SECRET.startsWith('dev-')) {
  throw new Error('Set JWT_ACCESS_SECRET / JWT_REFRESH_SECRET before running in production.');
}

export const env = {
  ...raw,
  isProd: raw.NODE_ENV === 'production',
  isTest: raw.NODE_ENV === 'test',
  // Dev secrets (OTP codes, reset links) are never exposed in production, whatever the flag says.
  exposeDevSecrets: raw.NODE_ENV !== 'production' && (raw.EXPOSE_DEV_SECRETS ?? true),
  clientOrigins: raw.CLIENT_ORIGIN.split(',').map((s) => s.trim()),
};
