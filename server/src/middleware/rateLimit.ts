import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const handler = { error: { code: 'RATE_LIMITED', message: 'Too many attempts. Please wait a moment and try again.' } };

/** Strict limiter for credential endpoints (per IP). Disabled under test. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: env.isTest ? 10_000 : env.isProd ? 30 : 500,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: handler,
});

export const apiLimiter = rateLimit({
  windowMs: 60_000,
  limit: env.isTest ? 10_000 : 300,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: handler,
});
