/** Keeps the identifier typed on the first step across the multi-step flow (survives reloads). */
const KEY = 'creators.auth-flow';

export interface FlowState {
  email?: string;
  phone?: string;
}

export const flowStore = {
  get(): FlowState {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) ?? '{}');
    } catch {
      return {};
    }
  },
  set(next: FlowState) {
    sessionStorage.setItem(KEY, JSON.stringify(next));
  },
  clear() {
    sessionStorage.removeItem(KEY);
  },
};

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const isStrongPassword = (v: string) => v.length >= 8 && /[A-Za-z]/.test(v) && /\d/.test(v) && /[^A-Za-z0-9]/.test(v);

/** "+919876543210" → "+91 98765 43210" */
export function prettyPhone(e164: string) {
  const m = e164.match(/^\+91(\d{5})(\d{5})$/);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}

export function normalisePhone(input: string) {
  const v = input.replace(/[\s()-]/g, '');
  if (v.startsWith('+')) return v;
  if (v.length === 10) return `+91${v}`;
  return `+${v}`;
}
export const isValidPhone = (input: string) => /^\+[1-9]\d{9,14}$/.test(normalisePhone(input));
