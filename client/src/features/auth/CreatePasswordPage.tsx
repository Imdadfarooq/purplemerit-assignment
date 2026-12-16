import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { PasswordField } from '@/components/ui/TextField';
import { FieldError } from '@/components/ui/FieldError';
import { pathForUser, useAuth } from '@/auth/AuthProvider';
import { api, ApiError } from '@/lib/api';
import type { SessionResponse } from '@/lib/types';
import { AuthBackdrop, AuthCard, BackButton, EmailChip, Heading } from './AuthLayout';
import { flowStore, isStrongPassword } from './flowStore';
import s from './Auth.module.css';

const RULE = 'Password must be 8+ characters and include a letter, a number, and a symbol.';

/** 3c — Continue with Email (new account). */
export function CreatePasswordPage() {
  const { email } = flowStore.get();
  const navigate = useNavigate();
  const { acceptSession } = useAuth();
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!email) return <Navigate to="/signin" replace />;

  const strong = isStrongPassword(password);
  const error = serverError ?? (touched && password && !strong ? RULE : null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!strong) return;
    setLoading(true);
    try {
      const session = await api<SessionResponse>('/auth/register', { method: 'POST', body: { email, password }, auth: false });
      flowStore.clear();
      navigate(pathForUser(acceptSession(session)), { replace: true });
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackdrop veil="heavy">
      <AuthCard labelledBy="create-title">
        <BackButton to="/signin" />
        <EmailChip value={email} onEdit={() => navigate('/signin')} />
        <Heading id="create-title" title="Create a password" subtitle="You're creating a new Creators.app account." />
        <form className={s.form} onSubmit={onSubmit} noValidate>
          <div className={s.fieldGroupLoose}>
            <PasswordField
              label="New password"
              hideLabel
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              autoFocus
              onBlur={() => setTouched(true)}
              onChange={(e) => {
                setPassword(e.target.value);
                setServerError(null);
                if (isStrongPassword(e.target.value)) setTouched(false);
              }}
              error={error}
              showErrorMessage={false}
              id="new-password"
            />
            {error ? (
              <FieldError id="new-password-err">{error}</FieldError>
            ) : (
              <p className={s.hint}>Use 8+ characters with a mix of letters, numbers &amp; symbols.</p>
            )}
          </div>
          <Button type="submit" size="xl" block inactive={!strong} loading={loading}>
            Create Account
          </Button>
        </form>
      </AuthCard>
    </AuthBackdrop>
  );
}
