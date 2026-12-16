import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { DeviceMobile, Envelope } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import { AppleIcon, GoogleIcon } from '@/components/ui/icons';
import { FieldError } from '@/components/ui/FieldError';
import { useToast } from '@/components/ui/Toast';
import { api, ApiError } from '@/lib/api';
import { AuthBackdrop, AuthCard } from './AuthLayout';
import { EMAIL_RE, flowStore, isValidPhone, normalisePhone } from './flowStore';
import s from './Auth.module.css';

/** 3a — Sign In or Sign Up (email) / ACC-001a (mobile number). */
export function SignInPage() {
  const [params, setParams] = useSearchParams();
  const method = params.get('method') === 'phone' ? 'phone' : 'email';
  const navigate = useNavigate();
  const toast = useToast();
  const [email, setEmail] = useState(() => flowStore.get().email ?? '');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const value = method === 'email' ? email : phone;
  const switchMethod = () => {
    setError(null);
    setParams(method === 'email' ? { method: 'phone' } : {}, { replace: true });
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    setError(null);
    if (method === 'email') {
      const normalised = email.trim().toLowerCase();
      if (!EMAIL_RE.test(normalised)) return setError('Please enter a valid email address.');
      setLoading(true);
      try {
        const { exists, hasPassword } = await api<{ exists: boolean; hasPassword: boolean }>('/auth/identify', {
          method: 'POST',
          body: { email: normalised },
          auth: false,
        });
        flowStore.set({ email: normalised });
        navigate(exists && hasPassword ? '/signin/password' : exists ? '/signin/forgot' : '/signin/create');
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Something went wrong.');
      } finally {
        setLoading(false);
      }
      return;
    }
    if (!isValidPhone(phone)) return setError('Please enter a valid mobile number.');
    setLoading(true);
    try {
      const e164 = normalisePhone(phone);
      const res = await api<{ devCode?: string }>('/auth/otp/send', { method: 'POST', body: { phone: e164 }, auth: false });
      flowStore.set({ phone: e164 });
      if (res.devCode) toast({ message: `Dev mode — your code is ${res.devCode}`, tone: 'neutral', duration: 10000 });
      navigate('/signin/verify');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'OTP_COOLDOWN') {
        flowStore.set({ phone: normalisePhone(phone) });
        navigate('/signin/verify');
      } else setError(err instanceof ApiError ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  const social = (provider: 'google' | 'apple') =>
    api(`/auth/oauth/${provider}`, { method: 'POST', auth: false }).catch((err: ApiError) => toast({ message: err.message, tone: 'neutral' }));

  return (
    <AuthBackdrop veil="light">
      <AuthCard variant="sectioned" labelledBy="welcome-title">
        <form className={s.sectionA} onSubmit={onSubmit} noValidate>
          <img className={s.brandMark} src="/brand-mark.png" alt="" width={72} height={72} />
          <div className={s.welcome}>
            <h1 id="welcome-title">Welcome to Creators.app</h1>
            <p className={s.body}>Please sign in or sign up below.</p>
          </div>
          <div className={s.form}>
            <div className={s.labelRow}>
              <label htmlFor="identifier" className={s.label}>
                {method === 'email' ? 'Email' : 'Mobile number'}
              </label>
              <button type="button" className={s.toggle} onClick={switchMethod}>
                {method === 'email' ? <DeviceMobile size={16} color="#353241" /> : <Envelope size={16} color="#353241" />}
                {method === 'email' ? 'Use Mobile Number' : 'Use Email'}
              </button>
            </div>
            {method === 'email' ? (
              <TextField
                key="email"
                id="identifier"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@email.com"
                value={email}
                autoFocus
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (error) setError(null);
                }}
                error={error}
                showErrorMessage={false}
              />
            ) : (
              <TextField
                key="phone"
                id="identifier"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+91 00000 00000"
                value={phone}
                autoFocus
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (error) setError(null);
                }}
                error={error}
                showErrorMessage={false}
              />
            )}
            {error && <FieldError id="identifier-err">{error}</FieldError>}
            <Button type="submit" size="xl" block inactive={!value.trim()} loading={loading}>
              {method === 'email' ? 'Continue with Email' : 'Send Code'}
            </Button>
          </div>
        </form>
        <div className={s.divider} />
        {method === 'email' && (
          <div className={s.sectionB}>
            <button type="button" className={s.social} onClick={() => social('google')}>
              <GoogleIcon />
              Sign in with Google
            </button>
            <button type="button" className={s.social} onClick={() => social('apple')}>
              <AppleIcon />
              Sign in with Apple
            </button>
          </div>
        )}
      </AuthCard>
    </AuthBackdrop>
  );
}
