import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeSlash } from '@phosphor-icons/react';
import { cx } from '@/lib/cx';
import { FieldError } from './FieldError';
import s from './TextField.module.css';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string;
  hideLabel?: boolean;
  error?: string | null;
  hint?: ReactNode;
  adornment?: ReactNode;
  font?: 'geist' | 'inter';
  labelStyle?: 'auth' | 'form';
  /** Render the error text inside the field (8px gap). Set false to place it yourself. */
  showErrorMessage?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hideLabel, error, hint, adornment, font = 'geist', labelStyle = 'form', showErrorMessage = true, className, id, ...rest },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errId = `${inputId}-err`;
  return (
    <div className={cx(s.field, className)}>
      {label && (
        <label htmlFor={inputId} className={cx(hideLabel ? 'sr-only' : labelStyle === 'auth' ? s.authLabel : s.formLabel)}>
          {label}
        </label>
      )}
      <div className={cx(s.box, error && s.error, font === 'inter' && s.inter)}>
        <input
          ref={ref}
          id={inputId}
          className={s.input}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? errId : undefined}
          aria-errormessage={error ? errId : undefined}
          {...rest}
        />
        {adornment && <span className={s.adornment}>{adornment}</span>}
      </div>
      {error && showErrorMessage && <FieldError id={errId}>{error}</FieldError>}
      {hint}
    </div>
  );
});

export const PasswordField = forwardRef<HTMLInputElement, TextFieldProps>(function PasswordField(props, ref) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField
      ref={ref}
      type={visible ? 'text' : 'password'}
      autoComplete="current-password"
      {...props}
      adornment={
        <button
          type="button"
          className={s.eye}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeSlash size={20} color="#353241" /> : <Eye size={20} color="#353241" />}
        </button>
      }
    />
  );
});
