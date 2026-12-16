import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { availabilityRouter } from './modules/availability/availability.routes.js';
import { callsRouter } from './modules/calls/calls.routes.js';
import { devRouter } from './modules/dev/dev.routes.js';
import { profileRouter } from './modules/profile/profile.routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'same-site' },
      contentSecurityPolicy: {
        directives: {
          // Cropped avatars are previewed from blob: URLs before upload.
          'img-src': ["'self'", 'data:', 'blob:'],
          // Let plain-HTTP self-hosting (e.g. behind a TLS-terminating proxy) work.
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );
  app.use(cors({ origin: env.clientOrigins, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (!env.isTest) app.use(pinoHttp({ logger, autoLogging: { ignore: (req) => req.url === '/api/health' } }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, uptime: process.uptime() }));

  app.use('/api', apiLimiter);
  app.use('/api/auth', authRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/availability', availabilityRouter);
  app.use('/api/calls', callsRouter);
  if (!env.isProd) app.use('/api/dev', devRouter);
  app.use('/api', notFoundHandler);

  app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR), { maxAge: '7d', immutable: true }));

  // In production the API also serves the built React app (single deployable).
  const clientDist = path.resolve(process.cwd(), '../client/dist');
  if (env.isProd && fs.existsSync(clientDist)) {
    app.use(express.static(clientDist, { maxAge: '1h', index: false }));
    app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
