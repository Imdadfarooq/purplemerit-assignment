import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cx } from '@/lib/cx';
import s from './Button.module.css';

type Variant = 'primary' | 'secondary' | 'brand' | 'danger' | 'dangerOutline' | 'light' | 'ghost' | 'muted';
type Size = 'xl' | 'lg' | 'md' | 'sm';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Visually disabled (design's grey state) while still announcing why via aria-disabled. */
  inactive?: boolean;
  loading?: boolean;
  block?: boolean;
  pill?: boolean;
  icon?: ReactNode;
  iconRight?: ReactNode;
  font?: 'geist' | 'inter';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', inactive, loading, block, pill, icon, iconRight, font, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx(s.btn, s[variant], s[size], inactive && s.inactive, block && s.block, pill && s.pill, font === 'inter' && s.inter, className)}
      disabled={disabled || loading}
      aria-disabled={inactive || undefined}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className={s.spinner} aria-hidden /> : icon}
      <span className={s.label}>{children}</span>
      {!loading && iconRight}
    </button>
  );
});
