import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import s from './DemoControls.module.css';

/**
 * Development-only helper (never shipped in production builds) to preview the
 * time-based call states from the design: C1 (scheduled), C48/C51 (join window) and C50/C51b (live).
 */
export function DemoControls() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const shift = async (offsetMinutes: number) => {
    await api('/dev/next-call', { method: 'POST', body: { offsetMinutes } });
    await qc.invalidateQueries({ queryKey: ['calls'] });
  };
  const reset = async () => {
    await api('/dev/reset', { method: 'POST', auth: false });
    window.location.reload();
  };
  return (
    <div className={s.wrap}>
      {open && (
        <div className={s.panel}>
          <p>Preview next-call states</p>
          <button onClick={() => shift(135)}>Starts in 2h 15m</button>
          <button onClick={() => shift(8)}>Join window (8 min)</button>
          <button onClick={() => shift(-2)}>Live (started 2 min ago)</button>
          <hr />
          <button onClick={reset}>Reset demo data</button>
        </div>
      )}
      <button className={s.toggle} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        Demo
      </button>
    </div>
  );
}
