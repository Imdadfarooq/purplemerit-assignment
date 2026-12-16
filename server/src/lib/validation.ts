import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email('Please enter a valid email address.');

/** Accepts Indian numbers in common formats ("+91 98765 43210", "9876543210") and normalises to E.164. */
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ''))
  .transform((v) => (v.startsWith('+') ? v : v.length === 10 ? `+91${v}` : `+${v}`))
  .refine((v) => /^\+[1-9]\d{9,14}$/.test(v), 'Please enter a valid mobile number.');

export const PASSWORD_RULE_MESSAGE = 'Password must be 8+ characters and include a letter, a number, and a symbol.';
export const passwordSchema = z
  .string()
  .min(8, PASSWORD_RULE_MESSAGE)
  .max(128)
  .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v), PASSWORD_RULE_MESSAGE);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Usernames need at least 3 characters.')
  .max(30, 'Usernames can be up to 30 characters.')
  .regex(/^[a-z0-9._]+$/, 'Use letters, numbers, dots or underscores only.');

export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm (24h).');
