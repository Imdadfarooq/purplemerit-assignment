import { Router, type CookieOptions, type Response } from 'express';
import { env } from '../../config/env.js';
import { store } from '../../db/store.js';
import type { User } from '../../db/types.js';
import { ah } from '../../lib/async.js';
import { unauthorized } from '../../lib/errors.js';
import { REFRESH_COOKIE, revokeSession, verifyRefreshToken } from '../../lib/tokens.js';
import { requireAuth, userOf } from '../../middleware/auth.js';
import { authLimiter } from '../../middleware/rateLimit.js';
import { validate } from '../../middleware/validate.js';
import { authService, issueSession } from './auth.service.js';
import {
  forgotSchema,
  identifySchema,
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
  registerSchema,
  resetSchema,
} from './auth.schemas.js';
import { toUserDto } from './user.dto.js';

const cookieOptions = (expires: Date): CookieOptions => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: 'lax',
  path: '/api/auth',
  expires,
});

function sendSession(res: Response, user: User, extra: Record<string, unknown> = {}, status = 200) {
  const { accessToken, refresh } = issueSession(user);
  res.cookie(REFRESH_COOKIE, refresh.token, cookieOptions(refresh.expiresAt));
  res.status(status).json({ accessToken, user: toUserDto(user), ...extra });
}

export const authRouter = Router();

authRouter.post('/identify', authLimiter, validate(identifySchema), (req, res) => {
  res.json(authService.identify(req.body));
});

authRouter.post(
  '/login',
  authLimiter,
  validate(loginSchema),
  ah(async (req, res) => sendSession(res, await authService.login(req.body.email, req.body.password))),
);

authRouter.post(
  '/register',
  authLimiter,
  validate(registerSchema),
  ah(async (req, res) => sendSession(res, await authService.register(req.body.email, req.body.password), { isNewUser: true }, 201)),
);

authRouter.post('/otp/send', authLimiter, validate(otpSendSchema), (req, res) => {
  res.json(authService.sendOtp(req.body.phone));
});

authRouter.post('/otp/verify', authLimiter, validate(otpVerifySchema), (req, res) => {
  const { user, isNewUser } = authService.verifyOtp(req.body.phone, req.body.code);
  sendSession(res, user, { isNewUser });
});

authRouter.post('/password/forgot', authLimiter, validate(forgotSchema), (req, res) => {
  res.json({ ok: true, ...authService.requestPasswordReset(req.body.email) });
});

authRouter.post(
  '/password/reset',
  authLimiter,
  validate(resetSchema),
  ah(async (req, res) => sendSession(res, await authService.resetPassword(req.body.token, req.body.password))),
);

/** Rotates the refresh token (old one is revoked) and returns a fresh access token. */
authRouter.post('/refresh', (req, res, next) => {
  const session = verifyRefreshToken(req.cookies?.[REFRESH_COOKIE] ?? '');
  const user = session && store.db.users.find((u) => u.id === session.userId);
  if (!session || !user) {
    res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
    return next(unauthorized('Your session has expired. Please sign in again.'));
  }
  revokeSession(session.id);
  sendSession(res, user);
});

authRouter.post('/logout', (req, res) => {
  const session = verifyRefreshToken(req.cookies?.[REFRESH_COOKIE] ?? '');
  if (session) revokeSession(session.id);
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: toUserDto(userOf(req)) });
});

authRouter.post('/oauth/:provider', (_req, res) => {
  res.status(501).json({
    error: { code: 'OAUTH_NOT_CONFIGURED', message: 'Social sign-in needs OAuth client credentials. Use email or mobile for now.' },
  });
});
