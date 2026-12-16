import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { store } from '../../db/store.js';
import { WEEKDAYS, type Availability, type Call, type Weekday } from '../../db/types.js';
import { conflict, notFound } from '../../lib/errors.js';
import { istDateKey, toMinutes } from '../../lib/time.js';
import { timeSchema } from '../../lib/validation.js';
import { requireAuth, userOf } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';

const blockSchema = z
  .object({ start: timeSchema, end: timeSchema })
  .refine((b) => toMinutes(b.end) > toMinutes(b.start), 'End time must be after start time.');

const daySchema = z
  .object({ enabled: z.boolean(), blocks: z.array(blockSchema).max(8) })
  .refine((d) => !d.enabled || d.blocks.length > 0, 'Add at least one time block or switch the day off.')
  .refine((d) => {
    const sorted = [...d.blocks].sort((a, b) => toMinutes(a.start) - toMinutes(b.start));
    return sorted.every((b, i) => i === 0 || toMinutes(b.start) >= toMinutes(sorted[i - 1].end));
  }, 'Time blocks on the same day can’t overlap.');

const availabilitySchema = z.object({
  timezone: z.string().min(1).max(64),
  weekly: z.object(Object.fromEntries(WEEKDAYS.map((d) => [d, daySchema])) as Record<Weekday, typeof daySchema>),
  rules: z.object({
    breakMinutes: z.number().int().min(0).max(120),
    noticeHours: z.number().int().min(0).max(24 * 14),
    horizonDays: z.number().int().min(1).max(365),
  }),
});

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD.');
const rangeSchema = z
  .object({ startDate: dateKey, endDate: dateKey, note: z.string().trim().max(80).default('') })
  .refine((r) => r.endDate >= r.startDate, 'End date must be on or after the start date.');

const getAvailability = (userId: string): Availability => {
  const found = store.db.availability.find((a) => a.userId === userId);
  if (!found) throw notFound('Availability not set up yet.');
  return found;
};

/** Booked or pending calls that fall inside an unavailable range (inclusive, IST days). */
function callsInRange(userId: string, startDate: string, endDate: string): Call[] {
  return store.db.calls
    .filter((c) => c.creatorId === userId && (c.status === 'upcoming' || c.status === 'requested'))
    .filter((c) => {
      const key = istDateKey(new Date(c.startAt));
      return key >= startDate && key <= endDate;
    })
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
}

const brief = (c: Call) => ({ id: c.id, name: c.requester.name, startAt: c.startAt, kind: c.kind, status: c.status });

export const availabilityRouter = Router();
availabilityRouter.use(requireAuth);

availabilityRouter.get('/', (req, res) => {
  const user = userOf(req);
  const availability = getAvailability(user.id);
  const unavailable = store.db.unavailable
    .filter((u) => u.userId === user.id && u.endDate >= istDateKey(new Date()))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  res.json({ ...availability, unavailable, bookingsSetUp: user.onboarding.bookingsSetUp });
});

availabilityRouter.put('/', validate(availabilitySchema), (req, res) => {
  const user = userOf(req);
  const body = req.body as z.infer<typeof availabilitySchema>;
  const current = getAvailability(user.id);
  // Normalise: sort blocks, drop blocks from disabled days.
  const weekly = Object.fromEntries(
    WEEKDAYS.map((d) => [
      d,
      {
        enabled: body.weekly[d].enabled,
        blocks: body.weekly[d].enabled ? [...body.weekly[d].blocks].sort((a, b) => toMinutes(a.start) - toMinutes(b.start)) : [],
      },
    ]),
  ) as Availability['weekly'];
  Object.assign(current, { timezone: body.timezone, weekly, rules: body.rules, updatedAt: new Date().toISOString() });
  user.onboarding.bookingsSetUp = true;
  user.timezone = body.timezone;
  store.persist();
  res.json({ ...current, bookingsSetUp: true });
});

availabilityRouter.post('/unavailable/preview', validate(rangeSchema), (req, res) => {
  const user = userOf(req);
  res.json({ affectedCalls: callsInRange(user.id, req.body.startDate, req.body.endDate).map(brief) });
});

availabilityRouter.post('/unavailable', validate(rangeSchema), (req, res) => {
  const user = userOf(req);
  const { startDate, endDate, note } = req.body as z.infer<typeof rangeSchema>;
  const overlap = store.db.unavailable.find((u) => u.userId === user.id && u.startDate <= endDate && u.endDate >= startDate);
  if (overlap) {
    throw conflict('RANGE_OVERLAP', `Those days overlap with an existing block${overlap.note ? ` (${overlap.note})` : ''}.`);
  }
  const range = { id: randomUUID(), userId: user.id, startDate, endDate, note, createdAt: new Date().toISOString() };
  store.db.unavailable.push(range);
  store.persist();
  // Booked calls stay booked — the creator decides whether to cancel them.
  res.status(201).json({ range, affectedCalls: callsInRange(user.id, startDate, endDate).map(brief) });
});

availabilityRouter.delete('/unavailable/:id', (req, res) => {
  const user = userOf(req);
  const before = store.db.unavailable.length;
  store.db.unavailable = store.db.unavailable.filter((u) => !(u.id === req.params.id && u.userId === user.id));
  if (store.db.unavailable.length === before) throw notFound();
  store.persist();
  res.status(204).end();
});
