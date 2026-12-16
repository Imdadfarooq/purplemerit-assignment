import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { cx } from '@/lib/cx';
import { blockLabel } from '@/lib/format';
import { WEEKDAYS, WEEKDAY_NAMES, type Weekday, type Weekly } from '@/lib/types';
import { humanList, sameBlocks, SHORT } from './time';
import s from './Availability.module.css';

/** C26 / C26b — Copy a day's hours to other days. */
export function CopyHoursPopover({ from, weekly, onApply, onClose }: { from: Weekday; weekly: Weekly; onApply: (days: Weekday[]) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const source = weekly[from];
  const targets = WEEKDAYS.filter((d) => d !== from);
  const matches = useMemo(() => targets.filter((d) => weekly[d].enabled && sameBlocks(weekly[d].blocks, source.blocks)), [targets, weekly, source.blocks]);
  const [picked, setPicked] = useState<Weekday[]>(() =>
    targets.filter((d) => !matches.includes(d) && ['mon', 'tue', 'wed', 'thu', 'fri'].includes(d) && weekly[d].enabled),
  );
  // When every weekday already matches, suggest the next enabled day (C26b → Saturday).
  useEffect(() => {
    if (picked.length === 0) {
      const next = targets.find((d) => !matches.includes(d) && weekly[d].enabled);
      if (next) setPicked([next]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && onClose();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const t = window.setTimeout(() => document.addEventListener('mousedown', onDown));
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const toggle = (d: Weekday) => setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));
  const label = picked.length === 1 ? `Copy to ${WEEKDAY_NAMES[picked[0]]}` : `Copy to ${picked.length} days`;
  const ordered = [...matches, ...targets.filter((d) => !matches.includes(d))];

  return (
    <div className={s.popover} ref={ref} role="dialog" aria-label={`Copy ${WEEKDAY_NAMES[from]}’s hours`}>
      <p className={s.popTitle}>Copy {WEEKDAY_NAMES[from]}’s hours to</p>
      <p className={s.popSub}>{source.blocks.map((b) => blockLabel(b.start, b.end)).join(', ')}</p>
      {matches.length > 0 && (
        <p className={s.popNote}>{humanList(matches.map((d) => SHORT[d]))} already have these hours — nothing to copy there.</p>
      )}
      {ordered.map((d) => {
        const same = matches.includes(d);
        return (
          <div key={d} className={cx(s.popOpt, same && s.popOptMuted)}>
            <Checkbox size={18} checked={picked.includes(d)} muted={same} disabled={same} onChange={() => toggle(d)} label={WEEKDAY_NAMES[d]} />
            <span className={s.popDay} onClick={() => !same && toggle(d)}>
              {WEEKDAY_NAMES[d]}
            </span>
            {same ? <em>Same hours</em> : !weekly[d].enabled ? <em>Turns it on</em> : null}
          </div>
        );
      })}
      <p className={s.popFoot}>Replaces the hours on the days you pick.</p>
      <div className={s.popActions}>
        <Button variant="secondary" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button size="sm" disabled={picked.length === 0} onClick={() => onApply(picked)} className={s.popApply}>
          {picked.length === 0 ? 'Copy' : label}
        </Button>
      </div>
    </div>
  );
}
