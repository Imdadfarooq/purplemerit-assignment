import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { defaultAvailability } from '../../db/seed.js';
import { store } from '../../db/store.js';
import type { User } from '../../db/types.js';
import { randomDigits, randomToken, safeEqual, sha256 } from '../../lib/crypto.js';
import { AppError, badRequest, conflict, unauthorized } from '../../lib/errors.js';
import { logger } from '../../lib/logger.js';
import { issueRefreshToken, signAccessToken } from '../../lib/tokens.js';

const OTP_TTL_MS = 10 * 60_000;
const OTP_RESEND_MS = 30_000;
const OTP_MAX_ATTEMPTS = 5;
const RESET_TTL_MS = 30 * 60_000;
// Constant-time-ish guard so a missing account costs the same as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

const findByEmail = (email: string) => store.db.users.find((u) => u.email === email);
const findByPhone = (phone: string) => store.db.users.find((u) => u.phone === phone);

function createUser(fields: Partial<User>): User {
  const user: User = {
    id: randomUUID(),
    email: null,
    phone: null,
    passwordHash: null,
    firstName: '',
    lastName: '',
    username: null,
    avatarUrl: null,
    website: { color: 'purple', font: 'Geist' },
    onboarding: { profileCompleted: false, websiteCompleted: false, bookingsSetUp: false },
    timezone: 'Asia/Kolkata',
    createdAt: new Date().toISOString(),
    ...fields,
  };
  store.db.users.push(user);
  store.db.availability.push(defaultAvailability(user.id));
  store.persist();
  return user;
}

export function issueSession(user: User) {
  const accessToken = signAccessToken(user.id);
  const refresh = issueRefreshToken(user.id);
  return { accessToken, refresh };
}

export const authService = {
  /** Tells the UI which screen comes next (existing → password, new → create password / OTP). */
  identify(input: { email?: string; phone?: string }) {
    const user = input.email ? findByEmail(input.email) : input.phone ? findByPhone(input.phone) : undefined;
    return { exists: Boolean(user), hasPassword: Boolean(user?.passwordHash) };
  },

  async login(email: string, password: string) {
    const user = findByEmail(email);
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !user.passwordHash || !ok) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect password. Try again or reset it.');
    }
    return user;
  },

  async register(email: string, password: string) {
    if (findByEmail(email)) throw conflict('EMAIL_TAKEN', 'An account with this email already exists. Log in instead.');
    return createUser({ email, passwordHash: await bcrypt.hash(password, 12) });
  },

  sendOtp(phone: string) {
    const now = Date.now();
    const existing = store.db.otps.find((o) => o.phone === phone);
    if (existing && now - new Date(existing.lastSentAt).getTime() < OTP_RESEND_MS) {
      const wait = Math.ceil((OTP_RESEND_MS - (now - new Date(existing.lastSentAt).getTime())) / 1000);
      throw new AppError(429, 'OTP_COOLDOWN', `Please wait ${wait}s before requesting a new code.`, { retryIn: wait });
    }
    const code = randomDigits(6);
    const challenge = {
      phone,
      codeHash: sha256(code),
      expiresAt: new Date(now + OTP_TTL_MS).toISOString(),
      attempts: 0,
      lastSentAt: new Date(now).toISOString(),
    };
    store.db.otps = store.db.otps.filter((o) => o.phone !== phone).concat(challenge);
    store.persist();
    // Plug an SMS provider (Twilio, MSG91…) in here. In dev we log the code instead.
    logger.info({ phone }, `OTP for ${phone}: ${env.exposeDevSecrets ? code : '[hidden]'}`);
    return { resendIn: OTP_RESEND_MS / 1000, expiresIn: OTP_TTL_MS / 1000, devCode: env.exposeDevSecrets ? code : undefined };
  },

  verifyOtp(phone: string, code: string) {
    const challenge = store.db.otps.find((o) => o.phone === phone);
    if (!challenge || new Date(challenge.expiresAt) < new Date()) {
      throw badRequest('OTP_EXPIRED', 'That code has expired. Request a new one.');
    }
    if (challenge.attempts >= OTP_MAX_ATTEMPTS) {
      throw new AppError(429, 'OTP_LOCKED', 'Too many wrong codes. Request a new one.');
    }
    if (!safeEqual(challenge.codeHash, sha256(code))) {
      challenge.attempts += 1;
      store.persist();
      throw badRequest('OTP_INVALID', 'That code didn’t match. Try again.', { attemptsLeft: OTP_MAX_ATTEMPTS - challenge.attempts });
    }
    store.db.otps = store.db.otps.filter((o) => o !== challenge);
    const existing = findByPhone(phone);
    const user = existing ?? createUser({ phone });
    store.persist();
    return { user, isNewUser: !existing };
  },

  requestPasswordReset(email: string) {
    const user = findByEmail(email);
    // Always respond the same way so the endpoint can't be used to probe accounts.
    if (!user) return { devResetUrl: undefined };
    const token = randomToken();
    store.db.resets = store.db.resets
      .filter((r) => r.userId !== user.id)
      .concat({ tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + RESET_TTL_MS).toISOString(), usedAt: null });
    store.persist();
    const url = `${env.clientOrigins[0]}/reset-password?token=${token}`;
    // Plug an email provider (SES, Resend, Postmark…) in here.
    logger.info({ email }, `Password reset link: ${env.exposeDevSecrets ? url : '[hidden]'}`);
    return { devResetUrl: env.exposeDevSecrets ? url : undefined };
  },

  async resetPassword(token: string, password: string) {
    const reset = store.db.resets.find((r) => r.tokenHash === sha256(token));
    if (!reset || reset.usedAt || new Date(reset.expiresAt) < new Date()) {
      throw badRequest('RESET_INVALID', 'This reset link is invalid or has expired. Request a new one.');
    }
    const user = store.db.users.find((u) => u.id === reset.userId);
    if (!user) throw unauthorized();
    user.passwordHash = await bcrypt.hash(password, 12);
    reset.usedAt = new Date().toISOString();
    // Sign out everywhere after a password change.
    store.db.sessions.filter((s) => s.userId === user.id && !s.revokedAt).forEach((s) => (s.revokedAt = new Date().toISOString()));
    store.persist();
    return user;
  },
};
