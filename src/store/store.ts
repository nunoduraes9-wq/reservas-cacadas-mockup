import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { buildSeed } from '../domain/seed';
import { advanceTo, hasDueEvents } from '../domain/engine';
import type { AppState } from '../domain/types';

// v4: extras, prices per group, friends and documents read automatically (v3: FENCAÇA calendar). Older saved data is discarded.
const STORAGE_KEY = 'jornada-mockup-v4';
/** Prefix of the hunter's saved search filters (sessionStorage, one key per user). */
export const FILTERS_KEY_PREFIX = 'jornada-filtros';

interface Store {
  s: AppState;
  toast: { text: string; kind: 'ok' | 'erro' } | null;
  /** Run a mutating engine action on a clone of the state. Returns true on success; shows the error otherwise. */
  act: (fn: (d: AppState) => void, okMessage?: string) => boolean;
  tick: (ms: number) => void;
  reset: () => void;
  notify: (text: string, kind?: 'ok' | 'erro') => void;
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      s: buildSeed(),
      toast: null,
      act: (fn, okMessage) => {
        const d = structuredClone(get().s);
        try {
          fn(d);
        } catch (e) {
          set({ toast: { text: (e as Error).message, kind: 'erro' } });
          return false;
        }
        set({ s: d, ...(okMessage ? { toast: { text: okMessage, kind: 'ok' as const } } : {}) });
        return true;
      },
      tick: (ms) => {
        const cur = get().s;
        if (!hasDueEvents(cur, cur.now + ms)) {
          set({ s: { ...cur, now: cur.now + ms } });
          return;
        }
        const d = structuredClone(cur);
        advanceTo(d, cur.now + ms);
        set({ s: d });
      },
      reset: () => {
        const keepUser = get().s.currentUserId;
        const s = buildSeed();
        s.currentUserId = keepUser;
        // Saved search filters belong to the demo session too: the next tester starts clean.
        try {
          for (const k of Object.keys(sessionStorage)) if (k.startsWith(FILTERS_KEY_PREFIX)) sessionStorage.removeItem(k);
        } catch { /* storage unavailable */ }
        set({ s, toast: { text: 'Dados de demonstração repostos.', kind: 'ok' } });
      },
      notify: (text, kind = 'ok') => set({ toast: { text, kind } }),
    }),
    { name: STORAGE_KEY, partialize: (st) => ({ s: st.s }) },
  ),
);

export const useS = () => useStore((st) => st.s);
export const useAct = () => useStore((st) => st.act);
export const useNow = () => useStore((st) => st.s.now);
export const useOnline = () => useStore((st) => st.s.online);
export const useMe = () => {
  const s = useS();
  return s.users.find((u) => u.id === s.currentUserId) ?? null;
};
