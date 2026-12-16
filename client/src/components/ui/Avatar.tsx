import { useState } from 'react';
import { initials } from '@/lib/format';
import s from './Avatar.module.css';

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: number;
  /** "light" = grey circle + dark letter, "dark" = #2b2b2b + white (sidebar), "night" = for dark cards. */
  tone?: 'light' | 'dark' | 'night';
  letters?: 1 | 2;
  fontSize?: number;
}

export function Avatar({ name, src, size = 24, tone = 'light', letters = 1, fontSize }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const text = letters === 1 ? initials(name).slice(0, 1) : initials(name);
  return (
    <span className={`${s.avatar} ${s[tone]}`} style={{ width: size, height: size, fontSize: fontSize ?? Math.round(size * 0.38) }} aria-hidden>
      {src && !failed ? <img src={src} alt="" onError={() => setFailed(true)} /> : text}
    </span>
  );
}
