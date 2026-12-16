import { useEffect, useState } from 'react';

/** Re-renders on an interval so countdowns ("Starts in 8 min") stay live. */
export function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export type CallPhase = 'scheduled' | 'joinable' | 'live';
export const JOIN_WINDOW_MS = 10 * 60_000;

export function callPhase(startAt: string, now: number): CallPhase {
  const start = new Date(startAt).getTime();
  if (now >= start) return 'live';
  if (start - now <= JOIN_WINDOW_MS) return 'joinable';
  return 'scheduled';
}
