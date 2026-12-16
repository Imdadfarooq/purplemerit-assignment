import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, Warning } from '@phosphor-icons/react';
import { cx } from '@/lib/cx';
import s from './Toast.module.css';

interface ToastInput {
  message: string;
  tone?: 'success' | 'successAlt' | 'error' | 'neutral';
  action?: { label: string; onClick: () => void };
  duration?: number;
}
interface ToastItem extends ToastInput {
  id: number;
}

const ToastContext = createContext<((t: ToastInput) => void) | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (t: ToastInput) => {
      const id = ++seq.current;
      setItems((list) => [...list.slice(-2), { ...t, id }]);
      window.setTimeout(() => dismiss(id), t.duration ?? (t.action ? 8000 : 4000));
    },
    [dismiss],
  );

  const value = useMemo(() => push, [push]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <div className={s.region} role="region" aria-live="polite" aria-label="Notifications">
          {items.map((t) => (
            <div key={t.id} className={cx(s.toast, s[t.tone ?? 'success'])}>
              {t.tone === 'error' ? <Warning size={16} weight="bold" /> : <Check size={16} weight="bold" />}
              <span className={s.msg}>{t.message}</span>
              {t.action && (
                <button
                  className={s.action}
                  onClick={() => {
                    t.action!.onClick();
                    dismiss(t.id);
                  }}
                >
                  {t.action.label}
                </button>
              )}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
