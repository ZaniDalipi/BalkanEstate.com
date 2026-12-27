import { useEffect, useRef } from 'react';
import { useAppContext } from '@/context/AppContext';
import { claimPhotoIntent } from '../utils/photoIntent';

/**
 * For a page whose photo viewer is not in the URL. Google/Apple sign-in leaves
 * the site, so the page comes back with the viewer closed: calls `onReopen`
 * with the photo the user asked to sign in for, and the viewer goes on from
 * there. Does nothing for a sign-in over the page, where the viewer stayed open.
 */
export function useReopenPhoto(photos: string[], onReopen: (index: number) => void): void {
  const { isAuthenticated } = useAppContext().state;
  const cameBackSignedIn = useRef(isAuthenticated).current;
  const latest = useRef({ photos, onReopen });
  latest.current = { photos, onReopen };
  const listed = photos.join('\n');

  useEffect(() => {
    if (!cameBackSignedIn) return;
    const index = claimPhotoIntent(latest.current.photos);
    if (index !== null) latest.current.onReopen(index);
  }, [cameBackSignedIn, listed]);
}
