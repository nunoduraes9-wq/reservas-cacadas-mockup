// §5.1 Pricing and commissions, §5.4 cancellations and refunds.
import { applyBp } from './money';

export const HUNTER_FEE_BP = 500; // 5 %
export const ENTITY_COMMISSION_BP = 500; // 5 %
export const PENALTY_BP = 250; // 2,5 % — entity cancellation penalty and platform retention on resale

export interface PriceBreakdown {
  base: number;
  hunterFee: number;
  hunterTotal: number;
  entityCommission: number;
  entityNet: number;
  platformGross: number;
}

export function priceBreakdown(base: number): PriceBreakdown {
  const hunterFee = applyBp(base, HUNTER_FEE_BP);
  const entityCommission = applyBp(base, ENTITY_COMMISSION_BP);
  return {
    base,
    hunterFee,
    hunterTotal: base + hunterFee,
    entityCommission,
    entityNet: base - entityCommission,
    platformGross: hunterFee + entityCommission,
  };
}

export type CancellationCase = 'entidade_cancela' | 'caçador_sem_revenda' | 'caçador_com_revenda';

export interface Settlement {
  hunterRefund: number;
  entityReceives: number; // from this booking
  entityPenalty: number; // paid by the entity to the platform
  platformKeeps: number; // from this booking
}

/** Final outcome of an original booking (base price P) for each cancellation case in §5.4. */
export function settle(base: number, c: CancellationCase): Settlement {
  const b = priceBreakdown(base);
  const quarter = applyBp(base, PENALTY_BP);
  switch (c) {
    case 'entidade_cancela':
      return { hunterRefund: b.hunterTotal, entityReceives: 0, entityPenalty: quarter, platformKeeps: quarter };
    case 'caçador_sem_revenda':
      return { hunterRefund: 0, entityReceives: b.entityNet, entityPenalty: 0, platformKeeps: b.platformGross };
    case 'caçador_com_revenda':
      return { hunterRefund: b.hunterTotal - quarter, entityReceives: 0, entityPenalty: 0, platformKeeps: quarter };
  }
}

export interface Cancellation {
  bookingId: string;
  cancelledAt: number;
}
export interface Resale {
  bookingId: string;
  confirmedAt: number;
}

/**
 * FIFO matching of resale bookings to hunter cancellations (§5.4): the first hunter to cancel is the
 * first to be refunded. Returns the pairs plus the cancellations still waiting for a resale.
 */
export function matchResalesFifo(cancellations: Cancellation[], resales: Resale[]) {
  const c = [...cancellations].sort((a, b) => a.cancelledAt - b.cancelledAt || a.bookingId.localeCompare(b.bookingId));
  const r = [...resales].sort((a, b) => a.confirmedAt - b.confirmedAt || a.bookingId.localeCompare(b.bookingId));
  const n = Math.min(c.length, r.length);
  const pairs = Array.from({ length: n }, (_, i) => ({ cancelledBookingId: c[i].bookingId, resaleBookingId: r[i].bookingId }));
  return { pairs, unmatched: c.slice(n).map((x) => x.bookingId) };
}
