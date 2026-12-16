import { store } from '../../db/store.js';
import type { Call, User } from '../../db/types.js';
import { badRequest, conflict, notFound } from '../../lib/errors.js';

const UNDO_WINDOW_MS = 60_000;
export const JOIN_WINDOW_MIN = 10;

const userCalls = (userId: string) => store.db.calls.filter((c) => c.creatorId === userId);
const overlaps = (a: Call, b: Call) => {
  const as = new Date(a.startAt).getTime();
  const bs = new Date(b.startAt).getTime();
  return as < bs + b.durationMinutes * 60_000 && bs < as + a.durationMinutes * 60_000;
};

function refund(call: Call) {
  // Payment provider refund call goes here (Razorpay/Stripe). We record it as refunded.
  if (call.payment.status !== 'refunded' && call.price > 0) {
    call.payment = { status: 'refunded', refundedAt: new Date().toISOString() };
  }
}

/** Lazily applies time-based transitions (expired requests, finished calls). */
function sweep(userId: string) {
  const now = Date.now();
  let changed = false;
  for (const c of userCalls(userId)) {
    if (c.status === 'requested' && (new Date(c.respondBy).getTime() < now || new Date(c.startAt).getTime() - 2 * 3_600_000 < now)) {
      c.status = 'expired';
      refund(c);
      changed = true;
    } else if (c.status === 'upcoming' && new Date(c.startAt).getTime() + c.durationMinutes * 60_000 < now) {
      c.status = 'completed';
      changed = true;
    }
  }
  if (changed) store.persist();
}

function findOwned(userId: string, id: string) {
  const call = store.db.calls.find((c) => c.id === id && c.creatorId === userId);
  if (!call) throw notFound('Call not found.');
  return call;
}

export function toCallDto(call: Call) {
  const others = store.db.calls.filter(
    (o) => o.id !== call.id && o.creatorId === call.creatorId && o.status === 'requested' && overlaps(o, call),
  );
  return { ...call, conflictCount: call.status === 'requested' ? others.length : 0 };
}

export const callsService = {
  overview(user: User) {
    sweep(user.id);
    const all = userCalls(user.id);
    const byStart = (a: Call, b: Call) => a.startAt.localeCompare(b.startAt);
    const requests = all.filter((c) => c.status === 'requested' && c.requester.type === 'fan').sort(byStart);
    const upcoming = all.filter((c) => c.status === 'upcoming').sort(byStart);
    const past = all
      .filter((c) => ['completed', 'declined', 'expired', 'cancelled'].includes(c.status))
      .sort((a, b) => b.startAt.localeCompare(a.startAt));
    const weekAgo = Date.now() - 7 * 86_400_000;
    const countSince = (list: Call[]) => list.filter((c) => new Date(c.requestedAt).getTime() > weekAgo).length;
    const booked = all.filter((c) => ['upcoming', 'completed'].includes(c.status));
    const stats = [
      { key: 'live', label: 'Total live streams', value: 0, delta: 0 },
      { key: 'video', label: 'Total video calls', value: booked.filter((c) => c.kind === 'video').length, delta: countSince(booked.filter((c) => c.kind === 'video')) },
      { key: 'audio', label: 'Total audio calls', value: booked.filter((c) => c.kind === 'voice').length, delta: countSince(booked.filter((c) => c.kind === 'voice')) },
      { key: 'bookings', label: 'Total bookings', value: booked.length, delta: countSince(booked) },
    ];
    return {
      requests: requests.map(toCallDto),
      upcoming: upcoming.filter((c) => c.requester.type === 'fan').map(toCallDto),
      past: past.map(toCallDto),
      stats,
      // Summary from the AI agent service (out of scope for this build) — static demo data.
      aiAgent: { brandsSpokenTo: ['Zomato', 'Lenskart'] },
      bookingLink: `creators.app/${user.username ?? 'me'}`,
    };
  },

  accept(user: User, id: string) {
    sweep(user.id);
    const call = findOwned(user.id, id);
    if (call.status !== 'requested') throw badRequest('NOT_PENDING', 'This request is no longer waiting for a response.');
    const clash = userCalls(user.id).find((o) => o.status === 'upcoming' && overlaps(o, call));
    if (clash) throw conflict('SLOT_TAKEN', `You already have a call with ${clash.requester.name} at this time.`);
    call.status = 'upcoming';
    call.payment = { status: 'captured', refundedAt: null };
    // First accepted request wins the slot; competing requests are released and refunded.
    const released = userCalls(user.id).filter((o) => o.id !== call.id && o.status === 'requested' && overlaps(o, call));
    for (const o of released) {
      o.status = 'declined';
      o.decline = { reason: 'Slot was booked', message: '', sentBookingLink: true, at: new Date().toISOString() };
      refund(o);
    }
    store.persist();
    return { call: toCallDto(call), released: released.map((o) => o.id) };
  },

  decline(user: User, id: string, input: { reason: string; message: string; sendBookingLink: boolean }) {
    const call = findOwned(user.id, id);
    if (call.status !== 'requested') throw badRequest('NOT_PENDING', 'This request is no longer waiting for a response.');
    call.status = 'declined';
    call.decline = { reason: input.reason, message: input.message, sentBookingLink: input.sendBookingLink, at: new Date().toISOString() };
    refund(call);
    // Notification to the fan (email/push) with message + booking link would be queued here.
    store.persist();
    return { call: toCallDto(call), refunded: call.payment.status === 'refunded' ? call.price : 0 };
  },

  undoDecline(user: User, id: string) {
    const call = findOwned(user.id, id);
    if (call.status !== 'declined' || !call.decline || Date.now() - new Date(call.decline.at).getTime() > UNDO_WINDOW_MS) {
      throw badRequest('UNDO_EXPIRED', 'This can no longer be undone.');
    }
    call.status = 'requested';
    call.decline = null;
    call.payment = { status: 'held', refundedAt: null };
    store.persist();
    return { call: toCallDto(call) };
  },

  cancel(user: User, ids: string[] | 'all-upcoming') {
    const targets =
      ids === 'all-upcoming'
        ? userCalls(user.id).filter((c) => c.status === 'upcoming')
        : ids.map((id) => findOwned(user.id, id)).filter((c) => c.status === 'upcoming');
    for (const c of targets) {
      c.status = 'cancelled';
      refund(c);
    }
    store.persist();
    return { cancelled: targets.map((c) => c.id) };
  },

  /** The next upcoming call (for the join card + global notification). */
  next(user: User) {
    sweep(user.id);
    const next = userCalls(user.id)
      .filter((c) => c.status === 'upcoming')
      .sort((a, b) => a.startAt.localeCompare(b.startAt))[0];
    return next ? toCallDto(next) : null;
  },
};
