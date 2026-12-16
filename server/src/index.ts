import { env } from './config/env.js';
import { createApp } from './app.js';
import { seedIfEmpty, DEMO, ONBOARDING_DEMO } from './db/seed.js';
import { store } from './db/store.js';
import { logger } from './lib/logger.js';

seedIfEmpty();

const server = createApp().listen(env.PORT, () => {
  logger.info(`API ready on http://localhost:${env.PORT}`);
  if (!env.isProd) logger.info(`Demo login: ${DEMO.email} / ${DEMO.password} — or phone +91 98765 43210. Onboarding demo: ${ONBOARDING_DEMO.email} / ${ONBOARDING_DEMO.password}`);
});

const shutdown = (signal: string) => {
  logger.info(`${signal} received, shutting down`);
  server.close(() => {
    store.flush();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
};
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
