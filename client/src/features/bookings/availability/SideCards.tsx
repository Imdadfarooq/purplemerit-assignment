import { CaretDown, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import type { Rules, UnavailableRange } from '@/lib/types';
import s from './Availability.module.css';

export const RECOMMENDED_RULES: Rules = { breakMinutes: 15, noticeHours: 24, horizonDays: 30 };

const month = (key: string) => new Date(`${key}T00:00:00`).toLocaleString('en-US', { month: 'short' }).toUpperCase();
const day = (key: string) => Number(key.slice(8, 10));

export function rangeBadge(r: UnavailableRange) {
  const sameMonth = r.startDate.slice(0, 7) === r.endDate.slice(0, 7);
  if (r.startDate === r.endDate) return { m: month(r.startDate), d: String(day(r.startDate)) };
  return sameMonth
    ? { m: month(r.startDate), d: `${day(r.startDate)}–${day(r.endDate)}` }
    : { m: `${month(r.startDate)}–${month(r.endDate)}`, d: `${day(r.startDate)}–${day(r.endDate)}` };
}

export function UnavailableDaysCard({ ranges, onAdd, onRemove }: { ranges: UnavailableRange[]; onAdd: () => void; onRemove: (r: UnavailableRange) => void }) {
  return (
    <section className={s.sideCard} aria-labelledby="unavail-title">
      <h2 id="unavail-title" className={s.sideTitle}>
        Unavailable days
      </h2>
      <p className={s.sideText}>No one can book you on these days. If your AI agent is on, it still takes brand calls.</p>
      {ranges.map((r) => {
        const b = rangeBadge(r);
        return (
          <div key={r.id} className={s.override}>
            <span className={s.dt}>
              <span>{b.m}</span>
              <strong>{b.d}</strong>
            </span>
            <span className={s.overrideText}>
              <strong>{r.note || 'Unavailable'}</strong>
              <span>Unavailable all day</span>
            </span>
            <button type="button" className={s.overrideRemove} onClick={() => onRemove(r)} aria-label={`Remove ${r.note || 'unavailable days'}`}>
              <X size={12} color="#8a8a96" />
            </button>
          </div>
        );
      })}
      <Button variant="secondary" size="sm" block onClick={onAdd}>
        Add unavailable days
      </Button>
    </section>
  );
}

const BREAKS = [0, 5, 10, 15, 30, 45, 60];
const NOTICE = [0, 1, 2, 4, 12, 24, 48, 72];
const HORIZON = [7, 14, 30, 60, 90];

function RuleSelect({ label, value, options, format, onChange }: { label: string; value: number; options: number[]; format: (n: number) => string; onChange: (n: number) => void }) {
  const id = `rule-${label.replace(/\s/g, '-').toLowerCase()}`;
  return (
    <div className={s.rule}>
      <label htmlFor={id}>{label}</label>
      <span className={s.ruleSelect}>
        <select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))}>
          {options.map((o) => (
            <option key={o} value={o}>
              {format(o)}
            </option>
          ))}
        </select>
        <span aria-hidden>{format(value)}</span>
        <CaretDown size={11} color="#5f5f69" aria-hidden />
      </span>
    </div>
  );
}

export function BookingRulesCard({ rules, onChange }: { rules: Rules; onChange: (r: Rules) => void }) {
  const isRecommended = JSON.stringify(rules) === JSON.stringify(RECOMMENDED_RULES);
  return (
    <section className={s.sideCard} style={{ gap: 14 }} aria-labelledby="rules-title">
      <h2 id="rules-title" className={s.sideTitle}>
        Booking rules
      </h2>
      <p className={s.sideText}>Recommended settings — most creators keep these.</p>
      <RuleSelect label="Break between calls" value={rules.breakMinutes} options={BREAKS} format={(n) => (n ? `${n} min` : 'No break')} onChange={(n) => onChange({ ...rules, breakMinutes: n })} />
      <RuleSelect label="Notice before a booking" value={rules.noticeHours} options={NOTICE} format={(n) => (n ? `${n} hour${n > 1 ? 's' : ''}` : 'None')} onChange={(n) => onChange({ ...rules, noticeHours: n })} />
      <RuleSelect label="Book up to" value={rules.horizonDays} options={HORIZON} format={(n) => `${n} days ahead`} onChange={(n) => onChange({ ...rules, horizonDays: n })} />
      <button type="button" className={s.reset} onClick={() => onChange(RECOMMENDED_RULES)} disabled={isRecommended}>
        Reset to recommended
      </button>
    </section>
  );
}

export function BarterCard() {
  return (
    <section className={s.sideCard} style={{ gap: 10 }} aria-labelledby="barter-title">
      <h2 id="barter-title" className={s.sideTitle}>
        Barter collaborations
      </h2>
      <p className={s.sideText}>
        Whether brands can offer you a product-exchange deal instead of a paid one — based on your Instagram follower count.
      </p>
      <p className={s.barterStatus}>
        <i /> Available to you — under 10,000 Instagram followers
      </p>
      <p className={s.sideText}>AI never takes a barter call, even if your AI agent is on. You’ll handle those yourself.</p>
    </section>
  );
}
