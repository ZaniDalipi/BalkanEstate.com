import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeLocalStorage } from '@/src/infrastructure/storage/safeLocalStorage';

/** Keep the memory small; old events drop off the front. */
const MAX_SEEN = 50;

interface NearbyState {
  /** Events already shown (see nearbyEventKey), remembered per browser. */
  seen: string[];
  /** Closed for this visit: no second nearby dialog until the app is reopened. */
  hiddenThisVisit: boolean;
  markSeen: (key: string) => void;
  hideForVisit: () => void;
}

/**
 * Which nearby events this visitor has been told about. If storage is
 * unavailable it is simply forgotten: at worst one dialog per visit.
 */
export const useNearbyEventStore = create<NearbyState>()(
  persist(
    (set) => ({
      seen: [],
      hiddenThisVisit: false,
      markSeen: (key) => set((s) => (s.seen.includes(key) ? s : { seen: [...s.seen, key].slice(-MAX_SEEN) })),
      hideForVisit: () => set({ hiddenThisVisit: true }),
    }),
    {
      name: 'balkan-nearby-events',
      version: 1,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ seen: s.seen }),
    },
  ),
);
