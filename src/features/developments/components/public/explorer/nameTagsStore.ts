// The buyer's choice to hide the building names on the explorer pictures. Remembered on this device.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { safeLocalStorage } from '@/src/app/store/safeLocalStorage';

interface NameTagsPrefs {
  showNames: boolean;
  toggleNames: () => void;
}

export const useNameTagsPrefs = create<NameTagsPrefs>()(
  persist(
    (set) => ({
      showNames: true,
      toggleNames: () => set((s) => ({ showNames: !s.showNames })),
    }),
    {
      name: 'explorer-name-tags',
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ showNames: s.showNames }),
    }
  )
);
