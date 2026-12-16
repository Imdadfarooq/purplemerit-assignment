import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { addHours, addMinutes, istAt, istDateKey } from '../lib/time.js';
import { store } from './store.js';
import type { Availability, Call, DbShape, User } from './types.js';

export const DEMO = {
  email: 'aanya@example.com',
  password: 'Creator@123',
  phone: '+919876543210',
};

/** Second demo account that has not onboarded yet, so reviewers can walk 3f → 3g → dashboard. */
export const ONBOARDING_DEMO = {
  email: 'new.creator@example.com',
  password: 'Creator@123',
};

function onboardingDemoUser(now: Date): User {
  return {
    id: randomUUID(),
    email: ONBOARDING_DEMO.email,
    phone: null,
    passwordHash: bcrypt.hashSync(ONBOARDING_DEMO.password, 10),
    firstName: '',
    lastName: '',
    username: null,
    avatarUrl: null,
    website: { color: 'purple', font: 'Geist' },
    onboarding: { profileCompleted: false, websiteCompleted: false, bookingsSetUp: false },
    timezone: 'Asia/Kolkata',
    createdAt: now.toISOString(),
  };
}

export function defaultAvailability(userId: string, timezone = 'Asia/Kolkata'): Availability {
  return {
    userId,
    timezone,
    weekly: {
      mon: { enabled: true, blocks: [{ start: '10:00', end: '13:00' }, { start: '15:00', end: '18:00' }] },
      tue: { enabled: true, blocks: [{ start: '10:00', end: '13:00' }, { start: '14:00', end: '18:00' }] },
      wed: { enabled: true, blocks: [{ start: '10:00', end: '18:00' }] },
      thu: { enabled: true, blocks: [{ start: '11:00', end: '13:00' }, { start: '14:00', end: '18:00' }] },
      fri: { enabled: true, blocks: [{ start: '10:00', end: '16:00' }] },
      sat: { enabled: true, blocks: [{ start: '11:00', end: '14:00' }] },
      sun: { enabled: false, blocks: [] },
    },
    rules: { breakMinutes: 15, noticeHours: 24, horizonDays: 30 },
    updatedAt: new Date().toISOString(),
  };
}

function call(partial: Omit<Call, 'id' | 'currency' | 'payment' | 'decline'> & Partial<Pick<Call, 'payment'>>): Call {
  return {
    id: randomUUID(),
    currency: 'INR',
    payment: partial.payment ?? { status: 'held', refundedAt: null },
    decline: null,
    ...partial,
  };
}

/** Builds demo data relative to "now" so the dashboard always looks alive. */
export function buildSeed(now = new Date()): DbShape {
  const userId = randomUUID();
  const user: User = {
    id: userId,
    email: DEMO.email,
    phone: DEMO.phone,
    passwordHash: bcrypt.hashSync(DEMO.password, 10),
    firstName: 'Aanya',
    lastName: 'Kapoor',
    username: 'aanya',
    avatarUrl: null,
    website: { color: 'purple', font: 'Geist' },
    onboarding: { profileCompleted: true, websiteCompleted: true, bookingsSetUp: false },
    timezone: 'Asia/Kolkata',
    createdAt: addHours(now, -24 * 120).toISOString(),
  };

  // Next call: ~2h15m from now, rounded to the next 5 minutes.
  const next = addMinutes(now, 135);
  next.setUTCSeconds(0, 0);
  next.setUTCMinutes(Math.ceil(next.getUTCMinutes() / 5) * 5);

  const priyaStart = istAt(3, '16:00', now);
  const calls: Call[] = [
    call({
      creatorId: userId,
      requester: {
        name: 'Priya Sharma',
        handle: '@priya.wellness',
        avatarUrl: '/avatars/priya.png',
        type: 'fan',
        note: 'Excited to chat about my wellness routine — first time booking! I’d love tips on building a morning habit.',
        previousBookings: 0,
        fanSince: addHours(now, -24 * 75).toISOString(),
      },
      kind: 'video',
      durationMinutes: 30,
      price: 1500,
      startAt: priyaStart.toISOString(),
      status: 'requested',
      requestedAt: addHours(now, -26).toISOString(),
      respondBy: addHours(now, 22).toISOString(),
    }),
    call({
      creatorId: userId,
      requester: {
        name: 'Rohan Mehta',
        handle: '@rohan.lifts',
        avatarUrl: '/avatars/rohan.png',
        type: 'fan',
        note: 'Quick fitness Q&A, following up on your last reel.',
        previousBookings: 2,
        fanSince: addHours(now, -24 * 300).toISOString(),
      },
      kind: 'voice',
      durationMinutes: 15,
      price: 800,
      startAt: istAt(4, '11:00', now).toISOString(),
      status: 'requested',
      requestedAt: addHours(now, -8).toISOString(),
      respondBy: addHours(now, 40).toISOString(),
    }),
    // A brand request for Priya's slot — creates the "1 other request for this time" conflict.
    call({
      creatorId: userId,
      requester: {
        name: 'Nike',
        handle: '@nike',
        avatarUrl: null,
        type: 'brand',
        note: 'Collab call about the winter running campaign.',
        previousBookings: 0,
        fanSince: null,
      },
      kind: 'video',
      durationMinutes: 30,
      price: 0,
      startAt: priyaStart.toISOString(),
      status: 'requested',
      requestedAt: addHours(now, -5).toISOString(),
      respondBy: addHours(now, 43).toISOString(),
    }),
    call({
      creatorId: userId,
      requester: { name: 'Kabir Singh', handle: '@kabir.codes', avatarUrl: '/avatars/kabir.png', type: 'fan', note: 'Career chat.', previousBookings: 1, fanSince: null },
      kind: 'video',
      durationMinutes: 30,
      price: 1500,
      startAt: next.toISOString(),
      status: 'upcoming',
      requestedAt: addHours(now, -72).toISOString(),
      respondBy: addHours(now, -30).toISOString(),
      payment: { status: 'captured', refundedAt: null },
    }),
    call({
      creatorId: userId,
      requester: { name: 'Ananya Rao', handle: '@ananya.reads', avatarUrl: '/avatars/ananya.png', type: 'fan', note: 'Book club picks.', previousBookings: 0, fanSince: null },
      kind: 'voice',
      durationMinutes: 15,
      price: 800,
      startAt: istAt(2, '18:00', now).toISOString(),
      status: 'upcoming',
      requestedAt: addHours(now, -50).toISOString(),
      respondBy: addHours(now, -2).toISOString(),
      payment: { status: 'captured', refundedAt: null },
    }),
    call({
      creatorId: userId,
      requester: { name: 'Meera Iyer', handle: '@meera.makes', avatarUrl: null, type: 'fan', note: 'Ceramics tips.', previousBookings: 3, fanSince: null },
      kind: 'video',
      durationMinutes: 30,
      price: 1500,
      startAt: istAt(5, '12:00', now).toISOString(),
      status: 'upcoming',
      requestedAt: addHours(now, -20).toISOString(),
      respondBy: addHours(now, 28).toISOString(),
      payment: { status: 'captured', refundedAt: null },
    }),
    call({
      creatorId: userId,
      requester: { name: 'Mamaearth', handle: '@mamaearth', avatarUrl: null, type: 'brand', note: 'Skincare launch.', previousBookings: 0, fanSince: null },
      kind: 'video',
      durationMinutes: 30,
      price: 0,
      startAt: istAt(12, '14:00', now).toISOString(),
      status: 'upcoming',
      requestedAt: addHours(now, -10).toISOString(),
      respondBy: addHours(now, 38).toISOString(),
      payment: { status: 'captured', refundedAt: null },
    }),
    call({
      creatorId: userId,
      requester: { name: 'Isha Verma', handle: '@isha.v', avatarUrl: null, type: 'fan', note: '', previousBookings: 0, fanSince: null },
      kind: 'voice',
      durationMinutes: 15,
      price: 800,
      startAt: istAt(-3, '17:00', now).toISOString(),
      status: 'completed',
      requestedAt: addHours(now, -24 * 6).toISOString(),
      respondBy: addHours(now, -24 * 4).toISOString(),
      payment: { status: 'captured', refundedAt: null },
    }),
  ];

  const fresh = onboardingDemoUser(now);

  return {
    users: [user, fresh],
    sessions: [],
    otps: [],
    resets: [],
    availability: [defaultAvailability(userId), defaultAvailability(fresh.id)],
    unavailable: [
      {
        id: randomUUID(),
        userId,
        startDate: istDateKey(istAt(10, '00:00', now)),
        endDate: istDateKey(istAt(13, '00:00', now)),
        note: 'Travelling',
        createdAt: now.toISOString(),
      },
    ],
    calls,
  };
}

export function seedIfEmpty() {
  if (store.isEmpty()) return store.reset(buildSeed());
  // Older data files predate the onboarding demo account; add it without touching anything else.
  if (!store.db.users.some((u) => u.email === ONBOARDING_DEMO.email)) {
    const fresh = onboardingDemoUser(new Date());
    store.db.users.push(fresh);
    store.db.availability.push(defaultAvailability(fresh.id));
    store.persist();
  }
}
