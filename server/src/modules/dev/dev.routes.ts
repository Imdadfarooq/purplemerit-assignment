import { Router } from 'express';
import { z } from 'zod';
import { buildSeed } from '../../db/seed.js';
import { store } from '../../db/store.js';
import { requireAuth, userOf } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

/** Development-only helpers to preview time-based states (join window, live call). Not mounted in production. */
export const devRouter = Router();

devRouter.post('/reset', (_req, res) => {
  store.reset(buildSeed());
  res.json({ ok: true });
});

devRouter.post('/next-call', requireAuth, validate(z.object({ offsetMinutes: z.number().int().min(-25).max(60 * 24) })), (req, res) => {
  const user = userOf(req);
  const next = store.db.calls
    .filter((c) => c.creatorId === user.id && c.status === 'upcoming')
    .sort((a, b) => a.startAt.localeCompare(b.startAt))[0];
  if (!next) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No upcoming calls.' } });
  const start = new Date(Date.now() + req.body.offsetMinutes * 60_000);
  start.setSeconds(0, 0);
  next.startAt = start.toISOString();
  store.persist();
  return res.json({ ok: true, startAt: next.startAt });
});
