import { useEffect, useState } from 'react';
import { Wallet, X } from '@phosphor-icons/react';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Modal } from '@/components/ui/Modal';
import { cx } from '@/lib/cx';
import { dayLabel, firstName, formatINR, timeLabel } from '@/lib/format';
import type { Call } from '@/lib/types';
import s from './DeclineModal.module.css';

const REASONS = ['I’m not available then', 'Not something I offer', 'Fully booked this week', 'Other'];
const MAX = 300;

/** C36 — Calls: Decline · Fan (modal). */
export function DeclineModal({
  call,
  onClose,
  onConfirm,
  submitting,
}: {
  call: Call | null;
  onClose: () => void;
  onConfirm: (call: Call, body: { reason: string; message: string; sendBookingLink: boolean }) => void;
  submitting: boolean;
}) {
  const [reason, setReason] = useState(REASONS[0]);
  const [message, setMessage] = useState('');
  const [sendLink, setSendLink] = useState(true);

  useEffect(() => {
    if (call) {
      setReason(REASONS[0]);
      setMessage('');
      setSendLink(true);
    }
  }, [call]);

  if (!call) return null;
  const name = firstName(call.requester.name);
  const summary = `${dayLabel(call.startAt).split(',').slice(0, 2).join(',')} · ${timeLabel(call.startAt)} · ${call.kind === 'video' ? 'Video' : 'Voice'} · ${call.durationMinutes} min · ${formatINR(call.price)}`;

  return (
    <Modal open onClose={onClose} width={560} labelledBy="decline-title" dismissible={!submitting}>
      <form
        className={s.modal}
        onSubmit={(e) => {
          e.preventDefault();
          onConfirm(call, { reason, message: message.trim(), sendBookingLink: sendLink });
        }}
      >
        <div className={s.head}>
          <div>
            <h2 id="decline-title">Decline {name}’s request?</h2>
            <p>{summary}</p>
          </div>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            <X size={15} color="#5f5f69" />
          </button>
        </div>

        <fieldset className={s.reason}>
          <legend>Reason</legend>
          <div className={s.chips} role="radiogroup" aria-label="Reason">
            {REASONS.map((r) => (
              <button key={r} type="button" role="radio" aria-checked={reason === r} className={cx(s.chip, reason === r && s.chipOn)} onClick={() => setReason(r)}>
                {r}
              </button>
            ))}
          </div>
        </fieldset>

        <div className={s.field}>
          <label htmlFor="decline-msg" className={s.label}>
            Message for {name} <span>(optional)</span>
          </label>
          <p className={s.help}>{name} will see this. A short note on why helps.</p>
          <div className={s.textarea}>
            <textarea
              id="decline-msg"
              rows={2}
              maxLength={MAX}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={`e.g. “So sorry ${name}, I’m travelling that day — would love to chat another time!”`}
              data-autofocus
            />
            <span className={s.counter}>
              {message.length} / {MAX}
            </span>
          </div>
        </div>

        <div className={s.sendLink}>
          <Checkbox checked={sendLink} onChange={setSendLink} size={18} label={`Send my booking link so ${name} can pick another time`} />
          <div onClick={() => setSendLink((v) => !v)}>
            <p className={s.sendTitle}>Send my booking link so {name} can pick another time</p>
            <p className={s.sendSub}>They’ll see your open times for the next 30 days.</p>
          </div>
        </div>

        <div className={s.what}>
          <Wallet size={14} color="#353241" />
          <p>
            {call.price ? `${name} gets ${formatINR(call.price)} back automatically.` : `${name} is notified automatically.`} The slot opens up for others.
          </p>
        </div>

        <div className={s.footer}>
          <Button variant="secondary" size="lg" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" size="md" loading={submitting}>
            Decline request
          </Button>
        </div>
      </form>
    </Modal>
  );
}
