import { z } from 'zod';
import { emailSchema, passwordSchema, phoneSchema } from '../../lib/validation.js';

export const identifySchema = z.union([
  z.object({ email: emailSchema }).strict(),
  z.object({ phone: phoneSchema }).strict(),
]);
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1, 'Enter your password.') });
export const registerSchema = z.object({ email: emailSchema, password: passwordSchema });
export const otpSendSchema = z.object({ phone: phoneSchema });
export const otpVerifySchema = z.object({ phone: phoneSchema, code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code.') });
export const forgotSchema = z.object({ email: emailSchema });
export const resetSchema = z.object({ token: z.string().min(20), password: passwordSchema });
