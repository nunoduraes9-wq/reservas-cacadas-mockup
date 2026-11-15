// §5.3 Seeded, reproducible lottery ordered by priority group [ASSUMPTION A5].
import type { PriorityGroup } from './types';

/** mulberry32 PRNG — small, deterministic, good enough for an auditable mock draw. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle<T>(items: T[], rand: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Residents and entity members draw first; everybody else after. Lower = earlier. */
export function priorityRank(g: PriorityGroup): number {
  return g === 'geral' ? 1 : 0;
}

export interface LotteryEntrant {
  id: string;
  priorityGroup: PriorityGroup;
}

export interface LotteryResult {
  seed: number;
  selected: { id: string; drawPosition: number }[];
  reserve: { id: string; reservePosition: number }[];
}

export function runLottery(entrants: LotteryEntrant[], slots: number, seed: number): LotteryResult {
  const rand = rng(seed);
  // Stable input order so the same seed always gives the same result.
  const sorted = [...entrants].sort((a, b) => a.id.localeCompare(b.id));
  const ranks = [...new Set(sorted.map((e) => priorityRank(e.priorityGroup)))].sort((a, b) => a - b);
  const ordered = ranks.flatMap((r) => shuffle(sorted.filter((e) => priorityRank(e.priorityGroup) === r), rand));
  return {
    seed,
    selected: ordered.slice(0, slots).map((e, i) => ({ id: e.id, drawPosition: i + 1 })),
    reserve: ordered.slice(slots).map((e, i) => ({ id: e.id, reservePosition: i + 1 })),
  };
}
