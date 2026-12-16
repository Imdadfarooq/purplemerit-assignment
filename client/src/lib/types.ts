export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export const WEEKDAYS: Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const WEEKDAY_NAMES: Record<Weekday, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export interface User {
  id: string;
  email: string | null;
  phone: string | null;
  firstName: string;
  lastName: string;
  username: string | null;
  avatarUrl: string | null;
  website: { color: 'purple' | 'charcoal' | 'orange' | 'red'; font: 'Geist' | 'Figtree' | 'DM Sans' | 'Urbanist' };
  onboarding: { profileCompleted: boolean; websiteCompleted: boolean; bookingsSetUp: boolean };
  timezone: string;
  nextStep: 'profile' | 'website' | 'dashboard';
}

export interface SessionResponse {
  accessToken: string;
  user: User;
  isNewUser?: boolean;
}

export interface TimeBlock {
  start: string;
  end: string;
}
export type Weekly = Record<Weekday, { enabled: boolean; blocks: TimeBlock[] }>;
export interface Rules {
  breakMinutes: number;
  noticeHours: number;
  horizonDays: number;
}
export interface UnavailableRange {
  id: string;
  startDate: string;
  endDate: string;
  note: string;
}
export interface AvailabilityResponse {
  timezone: string;
  weekly: Weekly;
  rules: Rules;
  unavailable: UnavailableRange[];
  bookingsSetUp: boolean;
}

export interface Call {
  id: string;
  requester: {
    name: string;
    handle: string;
    avatarUrl: string | null;
    type: 'fan' | 'brand';
    note: string;
    previousBookings: number;
    fanSince: string | null;
  };
  kind: 'video' | 'voice';
  durationMinutes: number;
  price: number;
  startAt: string;
  status: 'requested' | 'upcoming' | 'declined' | 'expired' | 'cancelled' | 'completed';
  requestedAt: string;
  respondBy: string;
  conflictCount: number;
  payment: { status: 'held' | 'captured' | 'refunded' };
}

export interface CallsOverview {
  requests: Call[];
  upcoming: Call[];
  past: Call[];
  stats: { key: string; label: string; value: number; delta: number }[];
  aiAgent: { brandsSpokenTo: string[] };
  bookingLink: string;
}

export interface AffectedCall {
  id: string;
  name: string;
  startAt: string;
  kind: 'video' | 'voice';
  status: string;
}
