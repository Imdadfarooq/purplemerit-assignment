import { useEffect, useMemo, useState } from 'react';
import { Calendar, CaretLeft, CaretRight, Warning, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api';
import { cx } from '@/lib/cx';
import { dateKey, dayLabel, timeLabel } from '@/lib/format';
import type { AffectedCall, UnavailableRange } from '@/lib/types';
import { previewUnavailable, useAddUnavailable } from '../api';
import s from './Availability.module.css';

const WEEK = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const keyOf = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const fmtKey = (k: string) => new Date(`${k}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000) + 1;

/** C27 — Availability: Add unavailable days (modal). */
export function AddUnavailableModal({ open, onClose, existing }: { open: boolean; onClose: () => void; existing: UnavailableRange[] }) {
  const today = dateKey(new Date());
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [affected, setAffected] = useState<AffectedCall[]>([]);
  const add = useAddUnavailable();
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setStart(null);
      setEnd(null);
      setNote('');
      setAffected([]);
    }
  }, [open]);

  const blocked = (k: string) => existing.find((r) => k >= r.startDate && k <= r.endDate);
  const from = start;
  const to = end ?? start;

  useEffect(() => {
    if (!from || !to) return setAffected([]);
    let live = true;
    previewUnavailable(from, to)
      .then((r) => live && setAffected(r.affectedCalls))
      .catch(() => live && setAffected([]));
    return () => {
      live = false;
    };
  }, [from, to]);

  const weeks = useMemo(() => {
    const first = new Date(cursor.y, cursor.m, 1);
    const offset = (first.getDay() + 6) % 7; // Monday-first
    const total = new Date(cursor.y, cursor.m + 1, 0).getDate();
    const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: total }, (_, i) => i + 1)];
    while (cells.length % 7) cells.push(null);
    return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  }, [cursor]);

  const pick = (k: string) => {
    if (!start || (start && end)) {
      setStart(k);
      setEnd(null);
      return;
    }
    if (k < start) {
      setStart(k);
      return;
    }
    // Don't allow a range that swallows an existing unavailable block.
    if (existing.some((r) => r.startDate <= k && r.endDate >= start)) {
      setStart(k);
      return;
    }
    setEnd(k);
  };

  const monthName = new Date(cursor.y, cursor.m, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const shift = (n: number) => setCursor(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));
  const canPrev = keyOf(cursor.y, cursor.m, 1) > today.slice(0, 8) + '01';
  const inMonth = existing.filter((r) => r.startDate.slice(0, 7) === keyOf(cursor.y, cursor.m, 1).slice(0, 7) || r.endDate.slice(0, 7) === keyOf(cursor.y, cursor.m, 1).slice(0, 7));

  const submit = () => {
    if (!from || !to) return;
    add.mutate(
      { startDate: from, endDate: to, note: note.trim() },
      {
        onSuccess: () => {
          toast({ message: `${daysBetween(from, to)} day${daysBetween(from, to) > 1 ? 's' : ''} marked unavailable`, tone: 'success' });
          onClose();
        },
        onError: (err) => toast({ message: err instanceof ApiError ? err.message : 'Could not save.', tone: 'error' }),
      },
    );
  };

  return (
    <Modal open={open} onClose={onClose} width={560} labelledBy="unavail-modal-title">
      <div className={s.modal}>
        <div className={s.modalHead}>
          <div>
            <h2 id="unavail-modal-title">Add unavailable days</h2>
            <p>Pick the days you’re not available. No one can book you on these days.</p>
          </div>
          <button type="button" className={s.modalClose} onClick={onClose} aria-label="Close">
            <X size={15} color="#5f5f69" />
          </button>
        </div>

        <div className={s.calendar}>
          <div className={s.calHead}>
            <button type="button" onClick={() => shift(-1)} disabled={!canPrev} aria-label="Previous month">
              <CaretLeft size={14} color="#5f5f69" />
            </button>
            <strong aria-live="polite">{monthName}</strong>
            <button type="button" onClick={() => shift(1)} aria-label="Next month">
              <CaretRight size={14} color="#5f5f69" />
            </button>
          </div>
          <div className={s.calWeek} aria-hidden>
            {WEEK.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div role="grid" aria-label={monthName}>
            {weeks.map((w, i) => (
              <div key={i} className={s.calRow} role="row">
                {w.map((d, j) => {
                  if (!d) return <span key={j} className={s.calCell} role="gridcell" />;
                  const k = keyOf(cursor.y, cursor.m, d);
                  const past = k < today;
                  const taken = blocked(k);
                  const isStart = from === k;
                  const isEnd = to === k;
                  const inRange = from && to && k > from && k < to;
                  return (
                    <button
                      key={j}
                      type="button"
                      role="gridcell"
                      className={cx(
                        s.calCell,
                        past && s.calPast,
                        taken && s.calTaken,
                        inRange && s.calMid,
                        (isStart || isEnd) && s.calEdge,
                        isStart && !isEnd && s.calStart,
                        isEnd && !isStart && s.calEnd,
                      )}
                      disabled={past || Boolean(taken)}
                      aria-selected={Boolean(isStart || isEnd || inRange)}
                      aria-label={`${fmtKey(k)}${taken ? ` — already unavailable (${taken.note || 'blocked'})` : ''}`}
                      onClick={() => pick(k)}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          {inMonth.map((r) => (
            <p key={r.id} className={s.calNote}>
              {fmtKey(r.startDate).split(', ')[1]}
              {r.endDate !== r.startDate ? `–${Number(r.endDate.slice(8))}` : ''} is already unavailable{r.note ? ` (${r.note})` : ''}
            </p>
          ))}
        </div>

        {from && to && (
          <p className={s.summary}>
            <Calendar size={14} color="#353241" />
            {from === to ? fmtKey(from) : `${fmtKey(from)} – ${fmtKey(to)}`} · {daysBetween(from, to)} day{daysBetween(from, to) > 1 ? 's' : ''} unavailable
          </p>
        )}

        <div className={s.noteField}>
          <label htmlFor="unavail-note">Note for yourself (optional)</label>
          <input id="unavail-note" value={note} maxLength={80} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Goa shoot" />
        </div>

        {affected.length > 0 && (
          <div className={s.affected} role="status">
            <p className={s.affectedHead}>
              <Warning size={14} color="#b06810" /> {affected.length} booked call{affected.length > 1 ? 's' : ''} fall{affected.length === 1 ? 's' : ''} on these days
            </p>
            {affected.map((c) => (
              <p key={c.id} className={s.affectedRow}>
                <strong>{c.name}</strong>
                <span>
                  {dayLabel(c.startAt)} · {timeLabel(c.startAt)} · {c.kind === 'video' ? 'Video' : 'Voice'}
                </span>
              </p>
            ))}
            <p className={s.affectedNote}>These calls stay booked. If you can’t make one, cancel it from Upcoming — they’ll get your booking link to pick another time.</p>
          </div>
        )}

        <div className={s.modalFooter}>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button size="md" onClick={submit} disabled={!from} loading={add.isPending}>
            Add unavailable days
          </Button>
        </div>
      </div>
    </Modal>
  );
}
