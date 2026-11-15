// §5.2 Payment holds. Values are config constants [ASSUMPTION A4].
import { HOUR, MIN } from './time';
import type { PaymentMethod } from './types';

export const HOLD_CONFIG = {
  mbwayMinutes: 15,
  transferHours: 48,
  transferLatestBeforeStartHours: 24,
  lotterySelectedHours: 48,
  mbwayAutoConfirmSeconds: 5,
};

/** Is bank transfer offered for a jornada starting at `start`, at instant `now`? */
export function transferAvailable(now: number, start: number): boolean {
  return start - HOLD_CONFIG.transferLatestBeforeStartHours * HOUR > now;
}

/** Hold deadline for a new booking. Returns null when the method can't be offered. */
export function holdDeadline(method: PaymentMethod, now: number, start: number): number | null {
  if (method === 'mbway') {
    if (now >= start) return null;
    return Math.min(now + HOLD_CONFIG.mbwayMinutes * MIN, start);
  }
  if (!transferAvailable(now, start)) return null;
  return Math.min(now + HOLD_CONFIG.transferHours * HOUR, start - HOLD_CONFIG.transferLatestBeforeStartHours * HOUR);
}

/** Hold given to an applicant selected in a lottery (or promoted from the reserve list). */
export function lotteryHoldDeadline(now: number, start: number): number {
  return Math.max(now, Math.min(now + HOLD_CONFIG.lotterySelectedHours * HOUR, start));
}

export function isHoldExpired(holdExpiresAt: number, now: number): boolean {
  return now >= holdExpiresAt;
}
