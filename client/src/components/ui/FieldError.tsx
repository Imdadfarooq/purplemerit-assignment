import type { ReactNode } from 'react';
import { WarningIcon } from './icons';
import s from './FieldError.module.css';

export function FieldError({ id, children, tone = 'field', size = 14 }: { id?: string; children: ReactNode; tone?: 'field' | 'upload'; size?: number }) {
  return (
    <p id={id} className={tone === 'upload' ? s.upload : s.error} role="alert">
      <WarningIcon size={size} color={tone === 'upload' ? '#E5484D' : '#353241'} />
      <span>{children}</span>
    </p>
  );
}
