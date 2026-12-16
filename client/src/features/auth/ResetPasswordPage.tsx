import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { FieldError } from '@/components/ui/FieldError';
import { PasswordField } from '@/components/ui/TextField';
import { pathForUser, useAuth } from '@/auth/AuthProvider';
import { api, ApiError } from '@/lib/api';
import type { SessionResponse } from '@/lib/types';
import { AuthBackdrop, AuthCard, Heading } from './AuthLayout';
import { isStrongPassword } from './flowStore';
import s from './Auth.module.css';

/** Landing page for the emailed reset link (same card language as "Create a password"). */
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const { acceptSession } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const strong = isStrongPassword(password);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!strong) return setError('Password must be 8+ characters and include a letter, a number, and a symbol.');
    setLoading(true);
    try {
      const session = await api<SessionResponse>('/auth/password/reset', { method: 'POST', body: { token, password }, auth: false });
      navigate(pathForUser(acceptSession(session)), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthBackdrop veil="heavy">
      <AuthCard labelledBy="newpw-title">
        <Heading id="newpw-title" title="Set a new password" subtitle="Choose a new password for your Creators.app account." />
        <form className={s.form} onSubmit={onSubmit} noValidate>
          <div className={s.fieldGroupLoose}>
            <PasswordField
              id="reset-password"
              label="New password"
              hideLabel
              autoComplete="new-password"
              placeholder="Create a password"
              value={password}
              autoFocus
              showErrorMessage={false}
              error={error}
              onChange={(e) => {
                setPassword(e.target.value);
                setError(null);
              }}
            />
            {error ? <FieldError id="reset-password-err">{error}</FieldError> : <p className={s.hint}>Use 8+ characters with a mix of letters, numbers &amp; symbols.</p>}
          </div>
          <Button type="submit" size="xl" block inactive={!strong} loading={loading}>
            Update Password
          </Button>
        </form>
        <p className={s.smallNote}>
          Link expired? <Link to="/signin">Start over</Link>
        </p>
      </AuthCard>
    </AuthBackdrop>
  );
}
