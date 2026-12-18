import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { pathForUser, useAuth } from '@/auth/AuthProvider';
import { FieldError } from '@/components/ui/FieldError';
import { TextField } from '@/components/ui/TextField';
import { useToast } from '@/components/ui/Toast';
import { UserGlyph } from '@/components/ui/icons';
import { api, ApiError } from '@/lib/api';
import { cx } from '@/lib/cx';
import type { User } from '@/lib/types';
import { AuthBackdrop } from '../auth/AuthLayout';
import { CropPhotoModal } from './CropPhotoModal';
import s from './Onboarding.module.css';

const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

async function readImageSize(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
      img.src = url;
    });
    return { w: img.naturalWidth, h: img.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 3f — Profile Completion (PRO-001 / PRO-002 and all error states). */
export function ProfilePage() {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  // Reached again from the account menu after onboarding: same screen, but it edits instead of onboarding.
  const editing = Boolean(user?.onboarding.profileCompleted);
  const fileInput = useRef<HTMLInputElement>(null);

  const [firstName, setFirstName] = useState(user?.firstName ?? '');
  const [lastName, setLastName] = useState(user?.lastName ?? '');
  const [username, setUsername] = useState(user?.username ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatarUrl ?? null);

  const [photoError, setPhotoError] = useState<string | null>(null);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [cropFile, setCropFile] = useState<File | null>(null);
  const [cropState, setCropState] = useState<'crop' | 'failed' | null>(null);
  const [pendingBlob, setPendingBlob] = useState<Blob | null>(null);
  const [uploading, setUploading] = useState(false);

  // Live username availability (debounced).
  useEffect(() => {
    const value = username.trim().toLowerCase();
    if (!value || value === user?.username) {
      setUsernameError(null);
      setSuggestions([]);
      return;
    }
    if (!USERNAME_RE.test(value)) {
      setSuggestions([]);
      setUsernameError(value.length < 3 ? null : 'Use letters, numbers, dots or underscores only.');
      return;
    }
    const ctrl = new AbortController();
    const t = window.setTimeout(async () => {
      try {
        const res = await api<{ available: boolean; suggestions: string[] }>(
          `/profile/username-availability?${new URLSearchParams({ username: value, firstName: firstName.trim(), lastName: lastName.trim() })}`,
          { signal: ctrl.signal },
        );
        setUsernameError(res.available ? null : 'This username is already taken.');
        setSuggestions(res.suggestions);
      } catch {
        /* ignore aborted/failed checks — submit re-validates */
      }
    }, 350);
    return () => {
      window.clearTimeout(t);
      ctrl.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- names only refine suggestions
  }, [username, user?.username]);

  const fieldsFilled = Boolean(firstName.trim() && lastName.trim() && username.trim());
  const ready = fieldsFilled && Boolean(avatarUrl) && !usernameError;

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/png', 'image/jpeg'].includes(file.type)) return setPhotoError('Use a PNG or JPG image.');
    if (file.size > 5 * 1024 * 1024) return setPhotoError('This file is too large. Please use a PNG or JPG under 5MB.');
    try {
      const { w, h } = await readImageSize(file);
      if (w < 300 || h < 300) return setPhotoError('Use an image at least 300 × 300px.');
    } catch {
      return setPhotoError('We couldn’t read that image. Try another one.');
    }
    setPhotoError(null);
    setCropFile(file);
    setCropState('crop');
  }

  async function upload(blob: Blob) {
    setPendingBlob(blob);
    setUploading(true);
    try {
      const form = new FormData();
      form.append('avatar', blob, 'avatar.png');
      const res = await api<{ avatarUrl: string }>('/profile/avatar', { method: 'POST', body: form });
      setAvatarUrl(res.avatarUrl);
      setPhotoError(null);
      setCropState(null);
      setCropFile(null);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INVALID_FILE') {
        setPhotoError(err.message);
        setCropState(null);
      } else setCropState('failed');
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!fieldsFilled) return;
    if (!avatarUrl) return setPhotoError('A profile photo is required');
    if (usernameError) return;
    setSubmitting(true);
    try {
      const res = await api<{ user: User }>('/profile', {
        method: 'PUT',
        body: { firstName, lastName, username: username.trim().toLowerCase(), avatarUrl },
      });
      setUser(res.user);
      if (editing) toast({ message: 'Profile updated' });
      navigate(pathForUser(res.user), { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.code === 'USERNAME_TAKEN') {
        setUsernameError(err.message);
        setSuggestions((err.details?.suggestions as string[]) ?? []);
      } else if (err instanceof ApiError) {
        setUsernameError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const buttonClass = ready ? s.continueReady : fieldsFilled ? (photoError ? s.continueBlocked : s.continueDark) : s.continueIdle;

  return (
    <AuthBackdrop veil="heavy">
      <form className={s.card} onSubmit={onSubmit} noValidate aria-labelledby="profile-title">
        <h1 id="profile-title" className={s.title}>
          {editing ? 'Edit your profile' : 'Complete your profile'}
        </h1>
        <p className={s.subtitle}>This is how fans will see you.</p>

        <input ref={fileInput} type="file" accept="image/png,image/jpeg" hidden onChange={onPick} />
        {avatarUrl ? (
          <div className={s.photoBlock}>
            <button type="button" className={s.photo} onClick={() => fileInput.current?.click()} aria-label="Change profile photo">
              <img src={avatarUrl} alt="" />
            </button>
            <button type="button" className={s.replace} onClick={() => fileInput.current?.click()}>
              Replace Photo
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={cx(s.avatarUpload, photoError && s.avatarError)}
            onClick={() => fileInput.current?.click()}
            aria-label="Upload a profile photo"
            aria-describedby={photoError ? 'photo-err' : undefined}
          >
            <span className={s.avatarCircle}>
              <UserGlyph size={45} />
            </span>
            <span className={s.plus} aria-hidden>
              +
            </span>
          </button>
        )}
        {photoError && (
          <FieldError id="photo-err" tone="upload" size={16}>
            {photoError}
          </FieldError>
        )}

        <div className={s.nameRow}>
          <TextField label="First Name" font="inter" placeholder="First name" autoComplete="given-name" value={firstName} onChange={(e) => setFirstName(e.target.value)} className={s.compactField} />
          <TextField label="Last Name" font="inter" placeholder="Last name" autoComplete="family-name" value={lastName} onChange={(e) => setLastName(e.target.value)} className={s.compactField} />
        </div>

        <div className={s.usernameField}>
          <TextField
            id="username"
            label="Username"
            font="inter"
            placeholder="Choose a username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/\s/g, '').toLowerCase())}
            error={usernameError}
            showErrorMessage={false}
            className={s.compactField}
          />
          {usernameError && <FieldError id="username-err">{usernameError}</FieldError>}
          {usernameError && suggestions.length > 0 && (
            <div className={s.suggestions}>
              <span>Try:</span>
              {suggestions.map((sug) => (
                <button key={sug} type="button" className={s.suggestion} onClick={() => setUsername(sug)}>
                  {sug}
                </button>
              ))}
            </div>
          )}
        </div>
        <p className={s.urlPreview}>creators.app/{username.trim() || 'username'}</p>

        <button type="submit" className={cx(s.continue, buttonClass)} aria-disabled={!fieldsFilled || undefined} disabled={submitting}>
          {submitting ? <span className={s.btnSpinner} aria-label="Saving" /> : editing ? 'Save changes' : 'Continue'}
        </button>
        {editing && (
          <button type="button" className={s.cancelEdit} onClick={() => navigate('/dashboard')}>
            Cancel
          </button>
        )}
      </form>

      {cropState && (
        <CropPhotoModal
          file={cropFile}
          state={cropState}
          saving={uploading}
          onCancel={() => {
            setCropState(null);
            setCropFile(null);
          }}
          onSave={upload}
          onRetry={() => (pendingBlob ? upload(pendingBlob) : setCropState('crop'))}
        />
      )}
    </AuthBackdrop>
  );
}
