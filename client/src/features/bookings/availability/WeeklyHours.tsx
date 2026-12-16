import { useState } from 'react';
import { Shield, X } from '@phosphor-icons/react';
import { Checkbox } from '@/components/ui/Checkbox';
import { cx } from '@/lib/cx';
import { blockLabel } from '@/lib/format';
import { WEEKDAYS, WEEKDAY_NAMES, type TimeBlock, type Weekday, type Weekly } from '@/lib/types';
import { CopyHoursPopover } from './CopyHoursPopover';
import { TimeBlockEditor } from './TimeBlockEditor';
import { sortBlocks, suggestBlock } from './time';
import s from './Availability.module.css';

type Editing = { day: Weekday; index: number | 'new' } | null;

export function WeeklyHours({ weekly, onChange }: { weekly: Weekly; onChange: (next: Weekly) => void }) {
  const [editing, setEditing] = useState<Editing>(null);
  const [copyFrom, setCopyFrom] = useState<Weekday | null>(null);

  const setDay = (day: Weekday, patch: Partial<Weekly[Weekday]>) => onChange({ ...weekly, [day]: { ...weekly[day], ...patch } });

  const toggleDay = (day: Weekday, on: boolean) => {
    setEditing(null);
    setDay(day, on ? { enabled: true, blocks: weekly[day].blocks.length ? weekly[day].blocks : [{ start: '10:00', end: '18:00' }] } : { enabled: false });
  };

  const saveBlock = (day: Weekday, index: number | 'new', block: TimeBlock) => {
    const blocks = [...weekly[day].blocks];
    if (index === 'new') blocks.push(block);
    else blocks[index] = block;
    setDay(day, { enabled: true, blocks: sortBlocks(blocks) });
    setEditing(null);
  };

  const removeBlock = (day: Weekday, index: number) => {
    const blocks = weekly[day].blocks.filter((_, i) => i !== index);
    setDay(day, { blocks, enabled: blocks.length > 0 });
  };

  const applyCopy = (from: Weekday, days: Weekday[]) => {
    const next = { ...weekly };
    for (const d of days) next[d] = { enabled: true, blocks: weekly[from].blocks.map((b) => ({ ...b })) };
    onChange(next);
    setCopyFrom(null);
  };

  return (
    <section className={s.card} aria-labelledby="weekly-title">
      <div className={s.cardHead}>
        <h2 id="weekly-title">Weekly hours</h2>
        <p>
          Set when you’re free. Fans and brands book from these hours — you approve every request. Brand calls follow your AI agent’s hours while it’s on.
        </p>
      </div>

      <div className={s.days}>
        {WEEKDAYS.map((day) => {
          const v = weekly[day];
          const edit = editing?.day === day ? editing : null;
          return (
            <div key={day} className={cx(s.day, !v.enabled && s.dayOff)}>
              <Checkbox checked={v.enabled} onChange={(on) => toggleDay(day, on)} label={`${WEEKDAY_NAMES[day]} available`} />
              <span className={s.dayName}>{WEEKDAY_NAMES[day]}</span>
              <div className={s.blocks}>
                {!v.enabled ? (
                  <span className={s.unavailable}>Unavailable</span>
                ) : (
                  <>
                    {v.blocks.map((b, i) =>
                      edit?.index === i ? (
                        <TimeBlockEditor
                          key={`edit-${i}`}
                          initial={b}
                          others={v.blocks.filter((_, j) => j !== i)}
                          onSave={(nb) => saveBlock(day, i, nb)}
                          onCancel={() => setEditing(null)}
                        />
                      ) : (
                        <span key={`${b.start}-${b.end}`} className={s.block}>
                          <button type="button" className={s.blockLabel} onClick={() => setEditing({ day, index: i })} aria-label={`Edit ${blockLabel(b.start, b.end)}`}>
                            {blockLabel(b.start, b.end)}
                          </button>
                          <button type="button" className={s.blockRemove} onClick={() => removeBlock(day, i)} aria-label={`Remove ${blockLabel(b.start, b.end)}`}>
                            <X size={10} weight="bold" />
                          </button>
                        </span>
                      ),
                    )}
                    {edit?.index !== 'new' && (
                      <button type="button" className={s.add} onClick={() => setEditing({ day, index: 'new' })} aria-label={`Add hours on ${WEEKDAY_NAMES[day]}`} disabled={v.blocks.length >= 8}>
                        +
                      </button>
                    )}
                    {edit?.index === 'new' && (
                      <>
                        <button type="button" className={s.add} aria-hidden tabIndex={-1}>
                          +
                        </button>
                        <span className={s.break} />
                        <TimeBlockEditor initial={suggestBlock(v.blocks)} others={v.blocks} onSave={(nb) => saveBlock(day, 'new', nb)} onCancel={() => setEditing(null)} />
                      </>
                    )}
                  </>
                )}
              </div>
              <div className={s.copyWrap}>
                <button
                  type="button"
                  className={cx(s.copy, copyFrom === day && s.copyOn)}
                  onClick={() => setCopyFrom(copyFrom === day ? null : day)}
                  disabled={!v.enabled || v.blocks.length === 0}
                  aria-expanded={copyFrom === day}
                >
                  Copy
                </button>
              </div>
              {copyFrom === day && <CopyHoursPopover from={day} weekly={weekly} onApply={(days) => applyCopy(day, days)} onClose={() => setCopyFrom(null)} />}
            </div>
          );
        })}
      </div>

      <div className={s.approval}>
        <Shield size={14} color="#353241" />
        <p>
          Changes to your hours only apply to new bookings — calls already booked won’t change. Every request needs your approval, and unanswered requests expire after 48h or 2h before the call.
        </p>
      </div>
    </section>
  );
}
