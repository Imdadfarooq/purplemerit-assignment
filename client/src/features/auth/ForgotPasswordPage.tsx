import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { api, ApiError } from '@/lib/api';
import { AuthBackdrop, AuthCard, BackButton, EmailChip, Heading } from './AuthLayout';
import { flowStore } from './flowStore';
import s from './Auth.module.css';

async function sendReset(email: string) {
  const res = await api<{ devResetUrl?: string }>('/auth/password/forgot', { method: 'POST', body: { email }, auth: false });
  // In development the API hands back the link so the flow can be tested without an inbox.
  if (res.devResetUrl) console.info('[dev] Password reset link:', res.devResetUrl);
  return res;
}

/** 3b-recovery-1 — Reset Password (Request), ACC-006. */
export function ForgotPasswordPage() {
  const { email } = flowStore.get();
  const navigate = useNavigate();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  if (!email) return <Navigate to="/signin" replace />;

  async function onSend() {
    setLoading(true);
    try {
      await sendReset(email!);
      navigate('/signin/forgot/sent');
    } catch (err) {
      toast({ message: err instanceof ApiError ? err.message : 'Could not send the link.', tone: 'error' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackdrop veil="heavy">
      <AuthCard labelledBy="reset-title">
        <BackButton to="/signin/password" />
        <EmailChip value={email} onEdit={() => navigate('/signin')} />
        <Heading id="reset-title" title="Reset your password" subtitle="We'll send a reset link to the email above." />
        <Button size="xl" block loading={loading} onClick={onSend} data-autofocus>
          Send Reset Link
        </Button>
      </AuthCard>
    </AuthBackdrop>
  );
}

/** 3b-recovery-2 — Check Your Inbox, ACC-006. */
export function ResetSentPage() {
  const { email } = flowStore.get();
  const navigate = useNavigate();
  const toast = useToast();
  if (!email) return <Navigate to="/signin" replace />;

  async function resend() {
    try {
      await sendReset(email!);
      toast({ message: 'We sent you a new link.', tone: 'neutral' });
    } catch (err) {
      toast({ message: err instanceof ApiError ? err.message : 'Could not resend.', tone: 'error' });
    }
  }

  return (
    <AuthBackdrop veil="heavy">
      <AuthCard labelledBy="inbox-title">
        <BackButton to="/signin/forgot" />
        <EmailChip value={email} onEdit={() => navigate('/signin')} />
        <Heading id="inbox-title" title="Check your inbox" subtitle={`We've sent a password reset link to ${email}.`} />
        <Button size="xl" block onClick={() => navigate('/signin/password')}>
          Back to Log In
        </Button>
        <p className={s.smallNote}>
          Didn&apos;t get it?{' '}
          <button type="button" onClick={resend}>
            Resend link
          </button>
        </p>
      </AuthCard>
    </AuthBackdrop>
  );
}
