import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { store } from '../../db/store.js';
import { ah } from '../../lib/async.js';
import { badRequest, conflict } from '../../lib/errors.js';
import { usernameSchema } from '../../lib/validation.js';
import { requireAuth, userOf } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { toUserDto } from '../auth/user.dto.js';

const RESERVED = new Set(['admin', 'api', 'app', 'login', 'signup', 'settings', 'dashboard', 'bookings', 'help', 'support']);

const isTaken = (username: string, exceptUserId?: string) =>
  RESERVED.has(username) || store.db.users.some((u) => u.username === username && u.id !== exceptUserId);

/** Suggests free alternatives in the style of the design: first.last, first_l, itsfirst. */
export function suggestUsernames(base: string, firstName = '', lastName = '', exceptUserId?: string) {
  const f = (firstName || base).toLowerCase().replace(/[^a-z0-9]/g, '');
  const l = lastName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const candidates = [l && `${f}.${l}`, l && `${f}_${l[0]}`, `its${f}`, `${f}.creates`, `${f}${new Date().getFullYear() % 100}`, `${f}_official`];
  return [...new Set(candidates.filter(Boolean) as string[])].filter((c) => !isTaken(c, exceptUserId)).slice(0, 3);
}

const uploadDir = path.resolve(env.UPLOAD_DIR);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

/** Sniffs magic bytes instead of trusting the client-provided mime type. */
function detectImage(buf: Buffer): 'png' | 'jpg' | null {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  return null;
}

const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'Enter your first name.').max(50),
  lastName: z.string().trim().min(1, 'Enter your last name.').max(50),
  username: usernameSchema,
  avatarUrl: z.string().min(1, 'A profile photo is required'),
});

const websiteSchema = z.object({
  color: z.enum(['purple', 'charcoal', 'orange', 'red']),
  font: z.enum(['Geist', 'Figtree', 'DM Sans', 'Urbanist']),
  completed: z.boolean().default(true),
});

export const profileRouter = Router();
profileRouter.use(requireAuth);

const availabilityQuery = z.object({
  username: usernameSchema,
  firstName: z.string().trim().max(50).optional(),
  lastName: z.string().trim().max(50).optional(),
});

profileRouter.get('/username-availability', validate(availabilityQuery, 'query'), (req, res) => {
  const user = userOf(req);
  const q = req.query as unknown as z.infer<typeof availabilityQuery>;
  const available = !isTaken(q.username, user.id);
  res.json({
    username: q.username,
    available,
    // Suggestions use the names typed in the form (they aren't saved yet).
    suggestions: available ? [] : suggestUsernames(q.username, q.firstName ?? user.firstName, q.lastName ?? user.lastName, user.id),
  });
});

profileRouter.post(
  '/avatar',
  upload.single('avatar'),
  ah(async (req, res) => {
    const file = req.file;
    if (!file) throw badRequest('NO_FILE', 'Choose a photo to upload.');
    const ext = detectImage(file.buffer);
    if (!ext) throw badRequest('INVALID_FILE', 'Use a PNG or JPG image.');
    const name = `${randomUUID()}.${ext}`;
    await fs.promises.mkdir(uploadDir, { recursive: true });
    await fs.promises.writeFile(path.join(uploadDir, name), file.buffer);
    res.status(201).json({ avatarUrl: `/uploads/${name}` });
  }),
);

profileRouter.put('/', validate(profileSchema), (req, res) => {
  const user = userOf(req);
  const body = req.body as z.infer<typeof profileSchema>;
  if (isTaken(body.username, user.id)) {
    throw conflict('USERNAME_TAKEN', 'This username is already taken.', {
      suggestions: suggestUsernames(body.username, body.firstName, body.lastName, user.id),
    });
  }
  Object.assign(user, {
    firstName: body.firstName,
    lastName: body.lastName,
    username: body.username,
    avatarUrl: body.avatarUrl,
  });
  user.onboarding.profileCompleted = true;
  store.persist();
  res.json({ user: toUserDto(user) });
});

profileRouter.put('/website', validate(websiteSchema), (req, res) => {
  const user = userOf(req);
  const body = req.body as z.infer<typeof websiteSchema>;
  user.website = { color: body.color, font: body.font };
  if (body.completed) user.onboarding.websiteCompleted = true;
  store.persist();
  res.json({ user: toUserDto(user) });
});
