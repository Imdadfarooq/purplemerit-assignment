import { Calendar, Clock, VideoCamera, Phone, Wallet, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cx } from '@/lib/cx';
import { dayLabel, durationLabel, firstName, formatINR, timeRange } from '@/lib/format';
import type { Call } from '@/lib/types';
import s from './RequestPanel.module.css';

const monthYear = (iso: string) => new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date(iso));

/** C23 — Calls: View details · Fan request (side panel). */
export function RequestPanel({
  call,
  onClose,
  onAccept,
  onDecline,
  accepting,
}: {
  call: Call | null;
  onClose: () => void;
  onAccept: () => void;
  onDecline: () => void;
  accepting: boolean;
}) {
  if (!call) return null;
  const name = firstName(call.requester.name);
  const left = new Date(call.respondBy).getTime() - Date.now();
  const first = call.requester.previousBookings === 0;
  return (
    <Modal open onClose={onClose} placement="panel" width={500} scrim="light" labelledBy="panel-title">
      <div className={s.panel}>
        <div className={s.head}>
          <span className={s.avatar}>{call.requester.name[0]}</span>
          <div className={s.headText}>
            <h2 id="panel-title">{call.requester.name}</h2>
            <p>
              {call.requester.handle}
              {call.requester.fanSince ? ` · Fan since ${monthYear(call.requester.fanSince)}` : ''}
            </p>
            <div className={s.chips}>
              <span className={s.chip}>{first ? 'First-time booking' : `Booked ${call.requester.previousBookings} calls before`}</span>
              <span className={cx(s.chip, s.chipWarn)}>
                <Clock size={11} color="#b06810" /> Respond in {durationLabel(left, 'short')}
              </span>
            </div>
          </div>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close details">
            <X size={16} color="#5f5f69" />
          </button>
        </div>

        <hr className={s.divider} />

        <dl className={s.details}>
          <div className={s.detail}>
            <span className={s.ic}>{call.kind === 'video' ? <VideoCamera size={15} color="#353241" /> : <Phone size={15} color="#353241" />}</span>
            <div>
              <dt>Call</dt>
              <dd>
                {call.kind === 'video' ? 'Video' : 'Voice'} call · {call.durationMinutes} min
              </dd>
            </div>
          </div>
          <div className={s.detail}>
            <span className={s.ic}>
              <Calendar size={15} color="#353241" />
            </span>
            <div>
              <dt>When</dt>
              <dd>
                {dayLabel(call.startAt)} · {timeRange(call.startAt, call.durationMinutes)} IST
              </dd>
              {call.conflictCount > 0 && (
                <p className={s.note}>
                  {call.conflictCount} other request{call.conflictCount > 1 ? 's' : ''} for this time — the first one you accept gets the slot
                </p>
              )}
            </div>
          </div>
          <div className={s.detail}>
            <span className={s.ic}>
              <Wallet size={15} color="#353241" />
            </span>
            <div>
              <dt>Payment</dt>
              <dd>{formatINR(call.price)} paid</dd>
              <p className={s.note}>Held safely until you accept. Refunded to {name} automatically if you decline.</p>
            </div>
          </div>
        </dl>

        {call.requester.note && (
          <div className={s.message}>
            <p className={s.messageLabel}>Message from {name}</p>
            <p className={s.messageBody}>“{call.requester.note}”</p>
          </div>
        )}

        <div className={s.footer}>
          <Button variant="dangerOutline" size="lg" onClick={onDecline}>
            Decline
          </Button>
          <Button size="md" onClick={onAccept} loading={accepting}>
            Accept
          </Button>
        </div>
      </div>
    </Modal>
  );
}
