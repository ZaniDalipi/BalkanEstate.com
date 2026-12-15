import { useEffect, useRef, useState } from 'react';
import type { Property } from '@/src/shared/types';
import { shareText } from '../../../domain/shareText';

/** How long "Link copied" stays up. */
const TOAST_MS = 2000;

/**
 * Share the listing: the system share sheet when there is one (the link only in `url`,
 * since many targets append it to the text and would show it twice), else copy the text
 * and link and say so.
 */
export function useShareProperty(property: Property, slug: string) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const share = async () => {
    const url = `${window.location.origin}/property/${slug}`;
    try {
      const text = shareText(property);
      if (navigator.share) {
        await navigator.share({ title: `${property.address}, ${property.city}`, text, url });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        setCopied(true);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), TOAST_MS);
      }
    } catch {
      // The visitor cancelled the share sheet, or it failed: nothing to show.
    }
  };

  return { copied, share };
}
