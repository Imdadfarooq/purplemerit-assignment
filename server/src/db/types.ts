export type ISODate = string;
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  passwordHash: string | null;
  firstName: string;
  lastName: string;
  username: string | null;
  avatarUrl: string | null;
  website: { color: 'purple' | 'charcoal' | 'orange' | 'red'; font: 'Geist' | 'Figtree' | 'DM Sans' | 'Urbanist' };
  onboarding: { profileCompleted: boolean; websiteCompleted: boolean; bookingsSetUp: boolean };
  timezone: string;
  createdAt: ISODate;
}

export interface RefreshSession {
  id: string; // jti
  userId: string;
  expiresAt: ISODate;
  revokedAt: ISODate | null;
  createdAt: ISODate;
}

export interface OtpChallenge {
  phone: string;
  codeHash: string;
  expiresAt: ISODate;
  attempts: number;
  lastSentAt: ISODate;
}

export interface PasswordReset {
  tokenHash: string;
  userId: string;
  expiresAt: ISODate;
  usedAt: ISODate | null;
}

export interface TimeBlock {
  start: string; // HH:mm
  end: string; // HH:mm
}

export interface Availability {
  userId: string;
  timezone: string;
  weekly: Record<Weekday, { enabled: boolean; blocks: TimeBlock[] }>;
  rules: { breakMinutes: number; noticeHours: number; horizonDays: number };
  updatedAt: ISODate;
}

export interface UnavailableRange {
  id: string;
  userId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (inclusive)
  note: string;
  createdAt: ISODate;
}

export type CallKind = 'video' | 'voice';
export type CallStatus = 'requested' | 'upcoming' | 'declined' | 'expired' | 'cancelled' | 'completed';

export interface Call {
  id: string;
  creatorId: string;
  requester: {
    name: string;
    handle: string;
    avatarUrl: string | null;
    type: 'fan' | 'brand';
    note: string;
    previousBookings: number;
    fanSince: ISODate | null;
  };
  kind: CallKind;
  durationMinutes: number;
  price: number; // in INR (whole rupees)
  currency: 'INR';
  startAt: ISODate;
  status: CallStatus;
  requestedAt: ISODate;
  respondBy: ISODate;
  payment: { status: 'held' | 'captured' | 'refunded'; refundedAt: ISODate | null };
  decline: { reason: string; message: string; sentBookingLink: boolean; at: ISODate } | null;
}

export interface DbShape {
  users: User[];
  sessions: RefreshSession[];
  otps: OtpChallenge[];
  resets: PasswordReset[];
  availability: Availability[];
  unavailable: UnavailableRange[];
  calls: Call[];
}
