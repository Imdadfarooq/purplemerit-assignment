import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FieldError';
import { useToast } from '@/components/ui/Toast';
import { pathForUser, useAuth } from '@/auth/AuthProvider';
import { api, ApiError } from '@/lib/api';
import { cx } from '@/lib/cx';
import type { SessionResponse } from '@/lib/types';
import { AuthBackdrop, AuthCard, BackButton, Heading } from './AuthLayout';
import { flowStore, prettyPhone } from './flowStore';
import s from './Auth.module.css';

const LENGTH = 6;
const RESEND_SECONDS = 30;

/** 3e — OTP Verification (ACC-004). */
export function OtpPage() {
  const { phone } = flowStore.get();
  const navigate = useNavigate();
  const toast = useToast();
  const { acceptSession } = useAuth();
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(''));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [seconds, setSeconds] = useState(RESEND_SECONDS);
  const refs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (seconds <= 0) return;
    const t = window.setTimeout(() => setSeconds((v) => v - 1), 1000);
    return () => window.clearTimeout(t);
  }, [seconds]);

  useEffect(() => refs.current[0]?.focus(), []);

  if (!phone) return <Navigate to="/signin?method=phone" replace />;

  const code = digits.join('');
  const setAt = (i: number, v: string) => {
    setError(null);
    setDigits((d) => d.map((x, j) => (j === i ? v : x)));
  };

  const onChange = (i: number, raw: string) => {
    const v = raw.replace(/\D/g, '');
    if (!v) return setAt(i, '');
    if (v.length > 1) return fill(v, i);
    setAt(i, v);
    refs.current[i + 1]?.focus();
  };

  const fill = (value: string, from = 0) => {
    const chars = value.replace(/\D/g, '').slice(0, LENGTH - from).split('');
    setError(null);
    setDigits((d) => d.map((x, j) => (j >= from && j - from < chars.length ? chars[j - from] : x)));
    refs.current[Math.min(from + chars.length, LENGTH - 1)]?.focus();
  };

  const onKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) {
      setAt(i - 1, '');
      refs.current[i - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < LENGTH - 1) refs.current[i + 1]?.focus();
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    fill(e.clipboardData.getData('text'));
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (code.length !== LENGTH) return;
    setLoading(true);
    try {
      const session = await api<SessionResponse>('/auth/otp/verify', { method: 'POST', body: { phone, code }, auth: false });
      flowStore.clear();
      navigate(pathForUser(acceptSession(session)), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    try {
      const res = await api<{ devCode?: string }>('/auth/otp/send', { method: 'POST', body: { phone }, auth: false });
      setSeconds(RESEND_SECONDS);
      setDigits(Array(LENGTH).fill(''));
      setError(null);
      refs.current[0]?.focus();
      toast({ message: res.devCode ? `New code sent — dev code ${res.devCode}` : 'New code sent.', tone: 'neutral' });
    } catch (err) {
      toast({ message: err instanceof ApiError ? err.message : 'Could not resend the code.', tone: 'error' });
    }
  }

  return (
    <AuthBackdrop veil="heavy">
      <AuthCard labelledBy="otp-title">
        <BackButton to="/signin?method=phone" />
        <Heading id="otp-title" title="Enter verification code" subtitle={`We sent a 6-digit code to ${prettyPhone(phone)}.`} />
        <form className={s.form} onSubmit={onSubmit} noValidate>
          <div className={s.otpRow} role="group" aria-label="Verification code">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => (refs.current[i] = el)}
                className={cx(s.otp, error && s.otpError)}
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                maxLength={i === 0 ? LENGTH : 1}
                value={d}
                aria-label={`Digit ${i + 1}`}
                aria-invalid={Boolean(error) || undefined}
                onChange={(e) => onChange(i, e.target.value)}
                onKeyDown={(e) => onKeyDown(i, e)}
                onPaste={onPaste}
                onFocus={(e) => e.target.select()}
              />
            ))}
          </div>
          {error && <FieldError>{error}</FieldError>}
          <p className={s.resend}>
            <span>Didn&apos;t get a code?</span>
            {seconds > 0 ? (
              <strong aria-live="polite">Resend in 00:{String(seconds).padStart(2, '0')}</strong>
            ) : (
              <button type="button" onClick={resend}>
                Resend code
              </button>
            )}
          </p>
          <Button type="submit" size="xl" block inactive={code.length !== LENGTH} loading={loading}>
            Verify
          </Button>
        </form>
      </AuthCard>
    </AuthBackdrop>
  );
}
