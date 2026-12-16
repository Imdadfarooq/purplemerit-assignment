import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { PasswordField } from '@/components/ui/TextField';
import { pathForUser, useAuth } from '@/auth/AuthProvider';
import { api, ApiError } from '@/lib/api';
import type { SessionResponse } from '@/lib/types';
import { AuthBackdrop, AuthCard, BackButton, EmailChip, Heading } from './AuthLayout';
import { flowStore } from './flowStore';
import s from './Auth.module.css';

/** 3b — Continue with Email (existing account). */
export function PasswordPage() {
  const { email } = flowStore.get();
  const navigate = useNavigate();
  const { acceptSession } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!email) return <Navigate to="/signin" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    setError(null);
    try {
      const session = await api<SessionResponse>('/auth/login', { method: 'POST', body: { email, password }, auth: false });
      flowStore.clear();
      navigate(pathForUser(acceptSession(session)), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackdrop veil="heavy">
      <AuthCard labelledBy="pw-title">
        <BackButton to="/signin" />
        <EmailChip value={email} onEdit={() => navigate('/signin')} />
        <Heading id="pw-title" title="Enter your password" subtitle="Welcome back! Enter your password to continue." />
        <form className={s.form} onSubmit={onSubmit} noValidate>
          <div className={s.fieldGroup}>
            <PasswordField
              label="Password"
              hideLabel
              placeholder="Enter your password"
              value={password}
              autoFocus
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError(null);
              }}
              error={error}
            />
            <div className={s.forgotRow}>
              <Link to="/signin/forgot" className={s.linkStrong}>
                Forgot password?
              </Link>
            </div>
          </div>
          <Button type="submit" size="xl" block inactive={!password} loading={loading}>
            Log In
          </Button>
        </form>
      </AuthCard>
    </AuthBackdrop>
  );
}
