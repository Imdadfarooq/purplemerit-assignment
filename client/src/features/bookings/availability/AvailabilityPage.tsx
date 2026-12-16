import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useBlocker, type BlockerFunction } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Calendar, CaretDown, CurrencyCircleDollar, Globe } from '@phosphor-icons/react';
import { useAuth } from '@/auth/AuthProvider';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api';
import { cx } from '@/lib/cx';
import type { Rules, UnavailableRange, Weekly } from '@/lib/types';
import { useAvailability, useRemoveUnavailable, useSaveAvailability } from '../api';
import { AddUnavailableModal } from './AddUnavailableModal';
import { BarterCard, BookingRulesCard, UnavailableDaysCard } from './SideCards';
import { cloneWeekly } from './time';
import { WeeklyHours } from './WeeklyHours';
import s from './Availability.module.css';

const TIMEZONES = [
  { id: 'Asia/Kolkata', label: 'Asia/Kolkata (IST)' },
  { id: 'Asia/Dubai', label: 'Asia/Dubai (GST)' },
  { id: 'Asia/Singapore', label: 'Asia/Singapore (SGT)' },
  { id: 'Europe/London', label: 'Europe/London (GMT)' },
  { id: 'America/New_York', label: 'America/New_York (ET)' },
  { id: 'America/Los_Angeles', label: 'America/Los_Angeles (PT)' },
];

interface Draft {
  timezone: string;
  weekly: Weekly;
  rules: Rules;
}

/** C5 / C25–C27 / C40–C42 — Availability & pricing. */
export function AvailabilityPage() {
  const { data, isLoading } = useAvailability();
  if (isLoading || !data)
    return (
      <div className={s.loading}>
        <Spinner size={24} />
      </div>
    );
  return <AvailabilityEditor saved={{ timezone: data.timezone, weekly: data.weekly, rules: data.rules }} unavailable={data.unavailable} firstSetup={!data.bookingsSetUp} />;
}

function AvailabilityEditor({ saved, unavailable, firstSetup }: { saved: Draft; unavailable: UnavailableRange[]; firstSetup: boolean }) {
  const toast = useToast();
  const { user, setUser } = useAuth();
  const save = useSaveAvailability();
  const removeRange = useRemoveUnavailable();
  const [draft, setDraft] = useState<Draft>(() => ({ ...saved, weekly: cloneWeekly(saved.weekly) }));
  const [baseline, setBaseline] = useState(saved);
  const [tab, setTab] = useState<'availability' | 'pricing'>('availability');
  const [pendingTab, setPendingTab] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(baseline), [draft, baseline]);
  // A first-time setup can be saved straight away (the defaults are a sensible start).
  const canSave = dirty || firstSetup;

  const shouldBlock = useCallback<BlockerFunction>(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname, [dirty]);
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const doSave = async () => {
    try {
      const res = await save.mutateAsync(draft);
      setBaseline({ timezone: res.timezone, weekly: res.weekly, rules: res.rules });
      setDraft({ timezone: res.timezone, weekly: cloneWeekly(res.weekly), rules: res.rules });
      if (user && !user.onboarding.bookingsSetUp) setUser({ ...user, onboarding: { ...user.onboarding, bookingsSetUp: true } });
      toast({ message: 'Availability saved · Your booked calls stay as they are', tone: 'success' });
      return true;
    } catch (err) {
      toast({ message: err instanceof ApiError ? err.message : 'Could not save your hours.', tone: 'error' });
      return false;
    }
  };

  const discard = () => setDraft({ ...baseline, weekly: cloneWeekly(baseline.weekly) });

  const switchTab = (next: 'availability' | 'pricing') => {
    if (next === tab) return;
    if (tab === 'availability' && dirty) return setPendingTab(true);
    setTab(next);
  };

  const bookingLink = `creators.app/${user?.username ?? 'you'}`;

  return (
    <div className={s.page}>
      <Link to="/bookings" className={s.back}>
        <ArrowLeft size={14} color="#5f5f69" /> Bookings
      </Link>

      <header className={s.header}>
        <div className={s.titleBlock}>
          <h1>Availability &amp; pricing</h1>
          <p>Set when people can book you, and what your calls cost.</p>
        </div>
        <label className={s.timezone}>
          <Globe size={14} color="#5f5f69" aria-hidden />
          <span className="sr-only">Timezone</span>
          <select value={draft.timezone} onChange={(e) => setDraft((d) => ({ ...d, timezone: e.target.value }))}>
            {TIMEZONES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
          <span aria-hidden>{TIMEZONES.find((t) => t.id === draft.timezone)?.label ?? draft.timezone}</span>
          <CaretDown size={12} color="#5f5f69" aria-hidden />
        </label>
        <button type="button" className={cx(s.save, save.isPending ? s.saving : canSave ? s.saveOn : s.saveOff)} onClick={doSave} disabled={!canSave || save.isPending} aria-live="polite">
          {save.isPending ? 'Saving…' : 'Save availability'}
        </button>
      </header>

      <div className={s.tabs} role="tablist" aria-label="Availability and pricing">
        <button role="tab" aria-selected={tab === 'availability'} className={cx(s.tab, tab === 'availability' && s.tabOn)} onClick={() => switchTab('availability')}>
          <Calendar size={15} color={tab === 'availability' ? '#fff' : '#5f5f69'} /> Availability
        </button>
        <button role="tab" aria-selected={tab === 'pricing'} className={cx(s.tab, tab === 'pricing' && s.tabOn)} onClick={() => switchTab('pricing')}>
          <CurrencyCircleDollar size={15} color={tab === 'pricing' ? '#fff' : '#5f5f69'} /> Pricing
        </button>
      </div>

      {tab === 'availability' ? (
        <div className={s.body}>
          <div className={s.leftCol}>
            <WeeklyHours weekly={draft.weekly} onChange={(weekly) => setDraft((d) => ({ ...d, weekly }))} />
          </div>
          <div className={s.rightCol}>
            <UnavailableDaysCard
              ranges={unavailable}
              onAdd={() => setAddOpen(true)}
              onRemove={(r) =>
                removeRange.mutate(r.id, { onSuccess: () => toast({ message: `${r.note || 'Unavailable days'} removed — those days are bookable again`, tone: 'success' }) })
              }
            />
            <BookingRulesCard rules={draft.rules} onChange={(rules) => setDraft((d) => ({ ...d, rules }))} />
            <BarterCard />
          </div>
        </div>
      ) : (
        <PricingPanel />
      )}

      <div className={s.floating}>
        <Globe size={16} color="#353241" aria-hidden />
        <div className={s.floatingText}>
          <span>Your booking page</span>
          <strong>{bookingLink}</strong>
        </div>
        <Button
          variant="secondary"
          size="sm"
          pill
          onClick={() =>
            navigator.clipboard
              ?.writeText(`https://${bookingLink}`)
              .then(() => toast({ message: 'Booking link copied', tone: 'neutral' }))
              .catch(() => toast({ message: `Your link: https://${bookingLink}`, tone: 'neutral' }))
          }
        >
          Copy
        </Button>
        <Button size="sm" pill icon={<ArrowUpRight size={14} color="#fff" />} onClick={() => window.open(`https://${bookingLink}`, '_blank', 'noopener')} className={s.openBtn}>
          Open
        </Button>
      </div>

      <AddUnavailableModal open={addOpen} onClose={() => setAddOpen(false)} existing={unavailable} />

      {/* C41 — leaving the page with unsaved changes */}
      <UnsavedModal
        open={blocker.state === 'blocked'}
        body="You changed your weekly hours. If you leave now, these changes won’t be saved."
        primary="Save and leave"
        dismiss="Keep editing"
        saving={save.isPending}
        onDiscard={() => {
          discard();
          blocker.proceed?.();
        }}
        onSave={async () => (await doSave()) && blocker.proceed?.()}
        onStay={() => blocker.reset?.()}
      />
      {/* C42 — switching to Pricing with unsaved changes */}
      <UnsavedModal
        open={pendingTab}
        body="You changed your weekly hours. Save them before you switch to Pricing, or they’ll be lost."
        primary="Save availability"
        dismiss="Stay on Availability"
        saving={save.isPending}
        onDiscard={() => {
          discard();
          setPendingTab(false);
          setTab('pricing');
        }}
        onSave={async () => {
          if (await doSave()) {
            setPendingTab(false);
            setTab('pricing');
          }
        }}
        onStay={() => setPendingTab(false)}
      />
    </div>
  );
}

function UnsavedModal(props: {
  open: boolean;
  body: string;
  primary: string;
  dismiss: string;
  saving: boolean;
  onDiscard: () => void;
  onSave: () => void;
  onStay: () => void;
}) {
  return (
    <Modal open={props.open} onClose={props.onStay} width={440} labelledBy="unsaved-title">
      <div className={s.unsaved}>
        <h2 id="unsaved-title">Save changes to availability?</h2>
        <p>{props.body}</p>
        <div className={s.unsavedActions}>
          <Button variant="secondary" size="lg" block onClick={props.onDiscard}>
            Discard
          </Button>
          <Button size="md" block onClick={props.onSave} loading={props.saving}>
            {props.primary}
          </Button>
        </div>
        <button type="button" className={s.keep} onClick={props.onStay}>
          {props.dismiss}
        </button>
      </div>
    </Modal>
  );
}

function PricingPanel() {
  const rows = [
    { name: 'Video call', meta: '30 min', price: '₹1,500' },
    { name: 'Voice call', meta: '15 min', price: '₹800' },
  ];
  return (
    <section className={s.card} style={{ maxWidth: 716 }} aria-labelledby="pricing-title">
      <div className={s.cardHead}>
        <h2 id="pricing-title">Call prices</h2>
        <p>What fans pay to book you. Brand calls are free — they’re where collab deals start.</p>
      </div>
      {rows.map((r) => (
        <div key={r.name} className={s.priceRow}>
          <span>
            <strong>{r.name}</strong> · {r.meta}
          </span>
          <strong>{r.price}</strong>
        </div>
      ))}
      <p className={s.sideText}>Price editing is coming next — reach out to support to change these today.</p>
    </section>
  );
}
