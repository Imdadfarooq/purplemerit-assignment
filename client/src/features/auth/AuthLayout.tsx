import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft } from '@phosphor-icons/react';
import { useLocation, useNavigate } from 'react-router-dom';
import { cx } from '@/lib/cx';
import { LandingPage } from '../landing/LandingPage';
import s from './Auth.module.css';

/**
 * Auth screens float over the (blurred) landing page.
 * `veil="light"` = 80% white + 2px blur (entry screen); `"heavy"` = 50% white + 9.3px blur (follow-up steps).
 */
export function AuthBackdrop({ veil, children }: { veil: 'light' | 'heavy'; children: ReactNode }) {
  const center = useRef<HTMLDivElement>(null);
  const { pathname, search } = useLocation();
  // Centre the card when a step opens, then pin its top so inline errors grow the card downwards
  // (as in the design) instead of making it jump.
  useLayoutEffect(() => {
    const el = center.current;
    if (!el) return;
    const place = () => {
      const card = el.firstElementChild as HTMLElement | null;
      if (!card || window.innerWidth <= 600) return el.style.removeProperty('padding-top');
      el.style.paddingTop = `${Math.max(40, Math.round((window.innerHeight - card.offsetHeight) / 2))}px`;
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [pathname, search]);
  return (
    <div className={s.stage}>
      <div className={s.backdrop}>
        <LandingPage inert />
      </div>
      <div className={cx(s.veil, veil === 'light' ? s.veilLight : s.veilHeavy)} />
      <div ref={center} className={s.center}>
        {children}
      </div>
    </div>
  );
}

export function AuthCard({ children, variant = 'simple', labelledBy }: { children: ReactNode; variant?: 'simple' | 'sectioned'; labelledBy?: string }) {
  return (
    <section className={cx(s.card, variant === 'simple' && s.cardSimple)} aria-labelledby={labelledBy}>
      {children}
    </section>
  );
}

export function BackButton({ to, label = 'Back' }: { to: string | number; label?: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" className={s.back} onClick={() => (typeof to === 'number' ? navigate(to) : navigate(to))} aria-label={label}>
      <ArrowLeft size={16} color="#5F5F69" />
    </button>
  );
}

export function EmailChip({ value, onEdit }: { value: string; onEdit: () => void }) {
  return (
    <div className={s.chip}>
      <span className={s.chipValue}>{value}</span>
      <button type="button" className={s.chipEdit} onClick={onEdit}>
        Edit
      </button>
    </div>
  );
}

export function Heading({ id, title, subtitle }: { id: string; title: string; subtitle: ReactNode }) {
  return (
    <div className={s.heading}>
      <h1 id={id} className={s.subheading}>
        {title}
      </h1>
      <p className={s.body}>{subtitle}</p>
    </div>
  );
}
