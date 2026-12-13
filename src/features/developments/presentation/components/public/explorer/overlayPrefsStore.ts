// What the buyer chose to see over the explorer pictures: the building names and the hero's headline block.
// Remembered on this device.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeLocalStorage } from '@/src/infrastructure/storage/safeLocalStorage';

interface OverlayPrefs {
  showNames: boolean;
  /** The hero's headline, builder and building chips over the left of the picture. */
  showIntro: boolean;
  toggleNames: () => void;
  setShowIntro: (show: boolean) => void;
}

export const useOverlayPrefs = create<OverlayPrefs>()(
  persist(
    (set) => ({
      showNames: true,
      showIntro: true,
      toggleNames: () => set((s) => ({ showNames: !s.showNames })),
      setShowIntro: (showIntro) => set({ showIntro }),
    }),
    {
      name: 'explorer-overlays',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ showNames: s.showNames, showIntro: s.showIntro }),
    }
  )
);
