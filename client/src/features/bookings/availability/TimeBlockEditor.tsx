import { useEffect, useRef, useState } from 'react';
import { Check, X } from '@phosphor-icons/react';
import { cx } from '@/lib/cx';
import { hhmmLabel } from '@/lib/format';
import type { TimeBlock } from '@/lib/types';
import { endAllowed, SLOTS, startInUse, toMin } from './time';
import s from './Availability.module.css';

interface Props {
  initial: TimeBlock;
  /** The day's other blocks (used to grey out times already in use). */
  others: TimeBlock[];
  onSave: (block: TimeBlock) => void;
  onCancel: () => void;
}

/** C25 — "+ Add hours" inline edit: start/end selects with a time list. */
export function TimeBlockEditor({ initial, others, onSave, onCancel }: Props) {
  const [start, setStart] = useState(initial.start);
  const [end, setEnd] = useState(initial.end);
  const [open, setOpen] = useState<'start' | 'end' | null>('start');
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const valid = endAllowed(start, end, others) && !startInUse(start, others);

  useEffect(() => {
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') (open ? setOpen(null) : onCancel());
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onCancel]);

  // Keep the selected option in view when the list opens.
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'center' });
  }, [open]);

  const options = SLOTS.map((t) => ({
    t,
    disabled: open === 'start' ? startInUse(t, others) : !endAllowed(start, t, others),
  }));

  const pick = (t: string) => {
    if (open === 'start') {
      setStart(t);
      if (toMin(end) <= toMin(t) || !endAllowed(t, end, others)) {
        const next = SLOTS.find((x) => endAllowed(t, x, others) && toMin(x) >= toMin(t) + 60) ?? SLOTS.find((x) => endAllowed(t, x, others));
        if (next) setEnd(next);
      }
      setOpen('end');
    } else {
      setEnd(t);
      setOpen(null);
    }
  };

  return (
    <div className={s.editor} ref={ref}>
      <button type="button" className={cx(s.select, open === 'start' && s.selectActive)} onClick={() => setOpen(open === 'start' ? null : 'start')} aria-haspopup="listbox" aria-expanded={open === 'start'}>
        {hhmmLabel(start)}
      </button>
      <span className={s.dash}>–</span>
      <button type="button" className={cx(s.select, open === 'end' && s.selectActive)} onClick={() => setOpen(open === 'end' ? null : 'end')} aria-haspopup="listbox" aria-expanded={open === 'end'}>
        {hhmmLabel(end)}
      </button>
      <button type="button" className={s.ok} onClick={() => valid && onSave({ start, end })} disabled={!valid} aria-label="Save hours">
        <Check size={14} color="#fff" weight="bold" />
      </button>
      <button type="button" className={s.no} onClick={onCancel} aria-label="Cancel">
        <X size={11} color="#5f5f69" weight="bold" />
      </button>

      {open && (
        <div className={cx(s.timeList, open === 'end' && s.timeListEnd)} role="listbox" aria-label={open === 'start' ? 'Start time' : 'End time'} ref={listRef}>
          <div className={s.timeScroll}>
            {options.map(({ t, disabled }) => {
              const selected = (open === 'start' ? start : end) === t;
              return (
                <button key={t} type="button" role="option" aria-selected={selected} aria-disabled={disabled} disabled={disabled} className={cx(s.opt, selected && s.optOn)} onClick={() => pick(t)}>
                  <span>{hhmmLabel(t)}</span>
                  {disabled && open === 'start' && <em>In use</em>}
                  {selected && <Check size={12} color="#18171d" weight="bold" />}
                </button>
              );
            })}
          </div>
          <hr />
          <p>Times already in your hours are greyed out.</p>
        </div>
      )}
    </div>
  );
}
