import { useCallback, useEffect, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import { shouldOpenInNewTab } from '@/shared/utils/pwa';
import { navigate, localizePath } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useSavedHomes, useToggleSavedHome } from '@/src/features/saved';

/**
 * The swipe deck over the assistant's matches. It starts over each time it
 * opens. Right saves the listing (unless it is saved already) and counts it;
 * left skips. Visit closes the deck and opens the listing (a new tab in an
 * installed app). Esc closes it.
 */
export function useSwipeDeck(isOpen: boolean, properties: Property[], onClose: () => void) {
  const toggleSavedHome = useToggleSavedHome();
  const savedHomes = useSavedHomes();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savedProps, setSavedProps] = useState<Property[]>([]);
  const [lastSwipeDir, setLastSwipeDir] = useState<'left' | 'right'>('left');

  useEffect(() => {
    if (isOpen) { setCurrentIndex(0); setSavedProps([]); setLastSwipeDir('left'); }
  }, [isOpen, properties]);

  const swipe = useCallback((dir: 'left' | 'right') => {
    const property = properties[currentIndex];
    if (!property) return;
    setLastSwipeDir(dir);
    if (dir === 'right') {
      setSavedProps(prev => [...prev, property]);
      if (!savedHomes.some(p => p.id === property.id)) toggleSavedHome(property);
    }
    setCurrentIndex(prev => prev + 1);
  }, [currentIndex, properties, toggleSavedHome, savedHomes]);

  const visit = useCallback(() => {
    const property = properties[currentIndex];
    if (!property) return;
    onClose();
    const path = paths.property(generatePropertySlug(property));
    if (shouldOpenInNewTab()) window.open(localizePath(path), '_blank', 'noopener,noreferrer');
    else navigate(path, { state: { property } });
  }, [currentIndex, properties, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return {
    currentIndex,
    savedCount: savedProps.length,
    lastSwipeDir,
    done: currentIndex >= properties.length,
    top: properties[currentIndex] as Property | undefined,
    next: properties[currentIndex + 1] as Property | undefined,
    swipe,
    visit,
  };
}
