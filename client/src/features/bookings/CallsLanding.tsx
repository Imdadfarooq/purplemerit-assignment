import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CaretRight, Clock, Phone, Sparkle, VideoCamera } from '@phosphor-icons/react';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { ApiError } from '@/lib/api';
import { cx } from '@/lib/cx';
import { dayBadge, dayLabel, dayOfMonth, durationLabel, firstName, formatINR, isToday, timeLabel, timeRange } from '@/lib/format';
import type { Call, CallsOverview } from '@/lib/types';
import { useAcceptCall, useCalls, useDeclineCall, useUndoDecline } from './api';
import { DeclineModal } from './DeclineModal';
import { MoreMenu } from './MoreMenu';
import { RequestPanel } from './RequestPanel';
import { callPhase, useNow } from './useNow';
import s from './Calls.module.css';

const kindLabel = (c: Call) => `${c.kind === 'video' ? 'Video' : 'Voice'} · ${c.durationMinutes} min`;
const KindIcon = ({ kind, size, color }: { kind: Call['kind']; size: number; color: string }) =>
  kind === 'video' ? <VideoCamera size={size} color={color} /> : <Phone size={size} color={color} />;

/** C1 — Calls: Landing (Fans), with C23/C36/C32/C48/C49/C50 states layered on top. */
export function CallsLanding() {
  const { data, isLoading, isError, refetch } = useCalls();
  const toast = useToast();
  const accept = useAcceptCall();
  const decline = useDeclineCall();
  const undo = useUndoDecline();
  const [details, setDetails] = useState<Call | null>(null);
  const [declining, setDeclining] = useState<Call | null>(null);

  if (isLoading)
    return (
      <div className={s.loading}>
        <Spinner size={24} />
      </div>
    );
  if (isError || !data)
    return (
      <div className={s.loading}>
        <p>Couldn’t load your bookings.</p>
        <Button variant="secondary" size="sm" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );

  const onAccept = (call: Call) =>
    accept.mutate(call.id, {
      onSuccess: () => {
        setDetails(null);
        toast({ message: `Call with ${firstName(call.requester.name)} confirmed · ${dayLabel(call.startAt)}, ${timeLabel(call.startAt)}`, tone: 'successAlt' });
      },
      onError: (err) => toast({ message: err instanceof ApiError ? err.message : 'Could not accept.', tone: 'error' }),
    });

  const onDecline = (call: Call, body: { reason: string; message: string; sendBookingLink: boolean }) =>
    decline.mutate(
      { id: call.id, ...body },
      {
        onSuccess: (res) => {
          setDeclining(null);
          setDetails(null);
          toast({
            message: res.refunded
              ? `Request declined · ${firstName(call.requester.name)} is refunded ${formatINR(res.refunded)}`
              : 'Request declined',
            tone: 'successAlt',
            action: { label: 'Undo', onClick: () => undo.mutate(call.id) },
          });
        },
        onError: (err) => toast({ message: err instanceof ApiError ? err.message : 'Could not decline.', tone: 'error' }),
      },
    );

  return (
    <div className={s.page}>
      <header className={s.header}>
        <div className={s.titleBlock}>
          <h1>Bookings</h1>
          <p>Manage 1:1 call requests from fans and brands, and your upcoming calls.</p>
        </div>
        <Link to="/bookings/availability" className={s.manageBtn}>
          <Calendar size={16} color="#18171d" />
          Manage availability &amp; Pricing
        </Link>
      </header>

      <Stats stats={data.stats} />

      <div className={s.body}>
        <div className={s.left}>
          <div className={s.toggleRow}>
            <button type="button" className={s.pastLink} onClick={() => toast({ message: `${data.past.length} past calls — full history is coming soon.`, tone: 'neutral' })}>
              Past calls <CaretRight size={12} color="#353241" />
            </button>
          </div>

          <section className={s.section} aria-labelledby="needs-title">
            <div className={s.sectionHead}>
              <h2 id="needs-title">NEEDS YOUR RESPONSE</h2>
              <span className={s.count}>{data.requests.length}</span>
              <span className={s.flex} />
              <span className={s.headNote}>Unanswered requests expire after 48h, or 2h before the call</span>
            </div>
            {data.requests.length === 0 ? (
              <div className={s.empty}>You’re all caught up — new requests will show up here.</div>
            ) : (
              data.requests.map((call) => (
                <RequestCard
                  key={call.id}
                  call={call}
                  busy={accept.isPending && accept.variables === call.id}
                  onDetails={() => setDetails(call)}
                  onAccept={() => onAccept(call)}
                  onDecline={() => setDeclining(call)}
                />
              ))
            )}
          </section>

          <section className={s.section} aria-labelledby="upcoming-title">
            <div className={s.sectionHead}>
              <h2 id="upcoming-title">UPCOMING</h2>
              <span className={s.count}>{data.upcoming.length}</span>
            </div>
            {data.upcoming.length === 0 ? (
              <div className={s.empty}>No upcoming calls yet. Accepted requests appear here.</div>
            ) : (
              <div className={s.upcomingList}>
                {data.upcoming.map((call, i) => (
                  <UpcomingRow key={call.id} call={call} isNext={i === 0} />
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className={s.right}>
          {data.upcoming[0] && <NextCallCard call={data.upcoming[0]} />}
          <AiBanner data={data} />
        </aside>
      </div>

      <RequestPanel
        call={details}
        onClose={() => setDetails(null)}
        onAccept={() => details && onAccept(details)}
        onDecline={() => {
          if (!details) return;
          setDeclining(details);
          setDetails(null);
        }}
        accepting={accept.isPending}
      />
      <DeclineModal call={declining} onClose={() => setDeclining(null)} onConfirm={onDecline} submitting={decline.isPending} />
    </div>
  );
}

function Stats({ stats }: { stats: CallsOverview['stats'] }) {
  return (
    <div className={s.statsWrap}>
      <div className={s.stats}>
        {stats.map((st) => (
          <div key={st.key} className={s.stat}>
            <div className={s.statInner}>
              <span className={s.statIcon}>
                <img src="/icons/broadcast.svg" alt="" width={15} height={15} />
              </span>
              <span className={s.statText}>
                <span className={s.statLabel}>{st.label}</span>
                <span className={s.statValue}>{st.value.toLocaleString('en-IN')}</span>
              </span>
            </div>
            <div className={s.trend}>
              <span className={s.trendIcon}>
                <img src="/icons/trendup.svg" alt="" width={17} height={17} />
              </span>
              <span>
                <b>+{st.delta}</b> from last week
              </span>
            </div>
          </div>
        ))}
      </div>
      <hr className={s.rule} />
    </div>
  );
}

function RequestCard({ call, busy, onDetails, onAccept, onDecline }: { call: Call; busy: boolean; onDetails: () => void; onAccept: () => void; onDecline: () => void }) {
  const now = useNow(60_000);
  const left = new Date(call.respondBy).getTime() - now;
  const meta =
    call.requester.previousBookings > 0
      ? `Booked ${call.requester.previousBookings} call${call.requester.previousBookings > 1 ? 's' : ''} before`
      : 'First-time booking';
  return (
    <article className={s.request} aria-label={`Request from ${call.requester.name}`}>
      <div className={s.reqTop}>
        <div className={s.reqWho}>
          <Avatar name={call.requester.name} src={call.requester.avatarUrl} size={24} />
          <div className={s.reqText}>
            <div className={s.nameRow}>
              <h3>{call.requester.name}</h3>
              <span className={s.chip}>
                <KindIcon kind={call.kind} size={12} color="#353241" />
                {kindLabel(call)}
              </span>
            </div>
            <p className={s.handle}>
              {call.requester.handle} · {meta}
            </p>
          </div>
        </div>
        <div className={s.price}>
          <strong>{formatINR(call.price)}</strong>
          <span className={cx(s.chip, s.chipWarn)}>
            <Clock size={11} color="#b06810" />
            Respond in {durationLabel(left, 'short')}
          </span>
        </div>
      </div>
      <div className={s.meta}>
        <span className={s.when}>
          <Calendar size={14} color="#5f5f69" />
          {dayLabel(call.startAt)} · {timeRange(call.startAt, call.durationMinutes)}
        </span>
        {call.conflictCount > 0 && (
          <span className={s.conflict}>
            <Clock size={11} color="#353241" />
            {call.conflictCount} other request{call.conflictCount > 1 ? 's' : ''} for this time · the first one you accept gets the slot
          </span>
        )}
      </div>
      <div className={s.actions}>
        <button type="button" className={s.detailsLink} onClick={onDetails}>
          View details <CaretRight size={12} color="#353241" />
        </button>
        <span className={s.flex} />
        <Button variant="secondary" size="sm" onClick={onDecline}>
          Decline
        </Button>
        <Button size="sm" onClick={onAccept} loading={busy} className={s.acceptBtn}>
          Accept
        </Button>
      </div>
    </article>
  );
}

function UpcomingRow({ call, isNext }: { call: Call; isNext: boolean }) {
  const now = useNow(isNext ? 10_000 : 60_000);
  const toast = useToast();
  const phase = isNext ? callPhase(call.startAt, now) : 'scheduled';
  const today = isToday(call.startAt);
  const startsIn = new Date(call.startAt).getTime() - now;
  const join = () => toast({ message: `Opening the lobby for your call with ${firstName(call.requester.name)}…`, tone: 'neutral' });

  return (
    <div className={s.row}>
      <div className={cx(s.date, today && s.dateToday)}>
        <span>{dayBadge(call.startAt)}</span>
        <strong>{dayOfMonth(call.startAt)}</strong>
      </div>
      <div className={s.rowWho}>
        <Avatar name={call.requester.name} src={phase === 'scheduled' ? call.requester.avatarUrl : null} size={24} fontSize={13} />
        <div className={s.rowInfo}>
          <strong>{call.requester.name}</strong>
          <span>
            <KindIcon kind={call.kind} size={13} color="#5f5f69" />
            {timeRange(call.startAt, call.durationMinutes)} · {kindLabel(call)} · {formatINR(call.price)}
          </span>
        </div>
      </div>
      <div className={s.rowActions}>
        {isNext && phase === 'scheduled' && (
          <span className={s.startsIn}>
            <Clock size={12} color="#353241" /> Starts in {durationLabel(startsIn)}
          </span>
        )}
        {phase === 'joinable' && (
          <>
            <span className={cx(s.startsIn, s.startsSoon)}>
              <Clock size={12} color="#2e9260" /> Starts in {durationLabel(startsIn)}
            </span>
            <Button size="sm" icon={<VideoCamera size={14} color="#fff" />} onClick={join}>
              Join
            </Button>
          </>
        )}
        {phase === 'live' && (
          <>
            <span className={s.live}>
              <i /> Live
            </span>
            <Button size="sm" variant="danger" icon={<VideoCamera size={14} color="#fff" />} onClick={join}>
              Join now
            </Button>
          </>
        )}
        {!isNext && (
          <Button variant="secondary" size="sm" onClick={() => toast({ message: `${call.requester.name} · ${dayLabel(call.startAt)}, ${timeRange(call.startAt, call.durationMinutes)}`, tone: 'neutral' })}>
            Details
          </Button>
        )}
        <MoreMenu />
      </div>
    </div>
  );
}

function NextCallCard({ call }: { call: Call }) {
  const now = useNow(10_000);
  const toast = useToast();
  const phase = callPhase(call.startAt, now);
  const start = new Date(call.startAt).getTime();
  const name = firstName(call.requester.name);
  const when = `${isToday(call.startAt) ? 'Today' : dayLabel(call.startAt)} · ${timeLabel(call.startAt)} · ${kindLabel(call)}`;
  const join = () => toast({ message: `Opening the lobby for your call with ${name}…`, tone: 'neutral' });

  return (
    <section className={s.next} aria-label="Next call">
      <div className={s.nextHead}>
        <span className={s.nextChip}>{phase === 'live' ? 'Live now' : 'Next call'}</span>
        <span className={s.flex} />
        <span className={s.nextWhen}>{phase === 'live' ? `Started ${durationLabel(now - start)} ago` : `in ${durationLabel(start - now)}`}</span>
      </div>
      <div className={s.nextPerson}>
        <span className={s.nextAvatar}>{call.requester.name[0]}</span>
        <div>
          <strong>{call.requester.name}</strong>
          <span>{when}</span>
        </div>
      </div>
      {phase === 'scheduled' && (
        <button type="button" className={s.nextBtnMuted} disabled>
          Opens at {timeLabel(new Date(start - 10 * 60_000))}
        </button>
      )}
      {phase === 'joinable' && (
        <button type="button" className={s.nextBtnLight} onClick={join}>
          Join call
        </button>
      )}
      {phase === 'live' && (
        <button type="button" className={s.nextBtnLive} onClick={join}>
          Join now
        </button>
      )}
      <p className={s.nextNote}>
        {phase === 'scheduled'
          ? 'You can join 10 minutes before the call.'
          : phase === 'joinable'
            ? `Check your camera and mic in the lobby before ${name} joins.`
            : `${name} is waiting for you.`}
      </p>
    </section>
  );
}

function AiBanner({ data }: { data: CallsOverview }) {
  const brands = data.aiAgent.brandsSpokenTo;
  if (!brands.length) return null;
  return (
    <div className={s.ai}>
      <Sparkle size={16} color="#18171d" />
      <p>
        Your AI agent spoke with {brands.length} brand{brands.length > 1 ? 's' : ''} — {brands.join(' and ')}
      </p>
      <a href="#" className={s.aiLink} onClick={(e) => e.preventDefault()}>
        View all <CaretRight size={12} color="#18171d" />
      </a>
    </div>
  );
}
