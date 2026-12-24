import { SHORT_LANDSCAPE_QUERY } from '@/src/shared/hooks/useMediaQuery';

/**
 * A phone held sideways: the short-landscape viewport, driven by a fingertip.
 * The pointer check keeps a short desktop browser window out; the width floor
 * inside SHORT_LANDSCAPE_QUERY keeps out a portrait phone whose keyboard is
 * open (that viewport is ~430×400, "landscape" but not turned).
 */
export const PHONE_LANDSCAPE_QUERY = `${SHORT_LANDSCAPE_QUERY} and (pointer: coarse)`;

/** The narrow side of a phone screen; tablets start around 600px. */
const PHONE_MAX_SHORT_SIDE = 500;

interface ScreenSize {
  width: number;
  height: number;
}

/** True when the device's screen (not the window) is phone-sized. */
export function isPhoneScreen(screen: ScreenSize): boolean {
  return Math.min(screen.width, screen.height) <= PHONE_MAX_SHORT_SIDE;
}

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'portrait') => Promise<void>;
};

/**
 * Ask the browser to hold the screen upright. Browsers only honour this for an
 * installed app or full screen (Android); everywhere else, and on iOS, it
 * rejects or is missing, and the rotate overlay does the job instead.
 */
export async function lockPortrait(orientation: LockableOrientation | undefined): Promise<boolean> {
  if (!orientation || typeof orientation.lock !== 'function') return false;
  try {
    await orientation.lock('portrait');
    return true;
  } catch {
    return false;
  }
}
