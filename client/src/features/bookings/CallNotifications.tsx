import { useState } from 'react';
import { X, VideoCamera } from '@phosphor-icons/react';
import { useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { durationLabel, firstName } from '@/lib/format';
import { useNextCall } from './api';
import { callPhase, useNow } from './useNow';
import s from './CallNotifications.module.css';

const SNOOZE_MS = 5 * 60_000;

/**
 * C51 / C51b — "Any page" notification for the next call (10 min before, and once it starts).
 * Mounted once in the app shell so it follows the creator across the dashboard.
 */
export function CallNotifications() {
  const { data: call } = useNextCall();
  const now = useNow(5_000);
  const toast = useToast();
  const location = useLocation();
  const [dismissed, setDismissed] = useState<Record<string, number>>({});

  if (!call) return null;
  const phase = callPhase(call.startAt, now);
  if (phase === 'scheduled') return null;
  const key = `${call.id}:${phase}`;
  if (dismissed[key] && dismissed[key] > now) return null;
  // On the bookings page the inline join card already covers the "starting soon" state.
  if (phase === 'joinable' && location.pathname === '/bookings') return null;

  const name = firstName(call.requester.name);
  const minutes = Math.max(1, Math.ceil((new Date(call.startAt).getTime() - now) / 60_000));
  const detail = `${call.requester.name} · ${call.kind === 'video' ? 'Video' : 'Voice'} · ${call.durationMinutes} min`;
  const dismiss = (ms = Number.MAX_SAFE_INTEGER) => setDismissed((d) => ({ ...d, [key]: ms === Number.MAX_SAFE_INTEGER ? ms : now + ms }));
  const open = () => toast({ message: `Opening the lobby for your call with ${name}…`, tone: 'neutral' });

  return (
    <aside className={s.card} role="alert" aria-live="assertive">
      <div className={s.top}>
        <span className={s.avatar}>{call.requester.name[0]}</span>
        <div className={s.text}>
          {phase === 'joinable' ? (
            <p className={s.kicker}>STARTS IN {durationLabel(minutes * 60_000).toUpperCase()}</p>
          ) : (
            <p className={`${s.kicker} ${s.kickerLive}`}>
              <i /> LIVE NOW
            </p>
          )}
          <h2>{phase === 'joinable' ? `Your call with ${name} is coming up` : `${name} is waiting — your call has started`}</h2>
          <p className={s.detail}>{detail}</p>
        </div>
        <button type="button" className={s.close} onClick={() => dismiss()} aria-label="Dismiss">
          <X size={13} color="#8a8a96" weight="bold" />
        </button>
      </div>
      <div className={s.actions}>
        {phase === 'joinable' ? (
          <>
            <Button variant="secondary" size="sm" block onClick={() => dismiss(SNOOZE_MS)}>
              Remind me in 5 min
            </Button>
            <Button size="sm" block icon={<VideoCamera size={14} color="#fff" />} onClick={open}>
              Open lobby
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" size="sm" block onClick={() => dismiss()}>
              Dismiss
            </Button>
            <Button variant="danger" size="sm" block icon={<VideoCamera size={14} color="#fff" />} onClick={open}>
              Join now
            </Button>
          </>
        )}
      </div>
    </aside>
  );
}
