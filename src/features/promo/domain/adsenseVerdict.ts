/** What the AdSense diagnostic concludes from what it found on the page. */

export interface SlotReport {
  client: string | null;
  slot: string | null;
  /** AdSense's own verdict: "filled", "unfilled", or null if it never answered. */
  adStatus: string | null;
  /** Set by AdSense once it has claimed the element. */
  claimed: boolean;
  testMode: boolean;
  size: string;
}

export interface AdsenseFacts {
  /** Did the tag in index.html actually load? */
  tagLoaded: boolean;
  /** 1 = ad requests are held pending consent; 0 = released. */
  pauseAdRequests: number | 'no queue';
  /** Slots currently on the page. Empty means none rendered — check consent and slot ids. */
  slots: SlotReport[];
  /** What AdSense answered over this page's lifetime, including slots since collapsed. */
  answered: { filled: number; unfilled: number };
}

export function adsenseVerdict({ tagLoaded, pauseAdRequests, slots, answered }: AdsenseFacts): string {
  if (!tagLoaded) {
    return 'The AdSense tag did not load. An ad blocker is the usual cause; otherwise check the script in index.html and the Network tab for adsbygoogle.js.';
  }
  if (pauseAdRequests === 1) {
    return 'Tag loaded, but ad requests are paused — marketing cookies have not been accepted. Accept them in the cookie banner and reload.';
  }
  if (answered.filled > 0 || slots.some(s => s.adStatus === 'filled')) {
    return 'Connected and serving: AdSense filled at least one slot.';
  }
  if (answered.unfilled > 0 || (slots.length > 0 && slots.every(s => s.adStatus === 'unfilled'))) {
    return `Connected: Google answered "unfilled" for ${answered.unfilled || slots.length} slot(s). The connection works, there is just no ad to serve — expected until the account is approved, or if the slot id does not belong to this publisher. Those slots have fallen back to the "Your Ad Here" placeholder.`;
  }
  if (slots.length === 0) {
    return 'Tag loaded and requests are live, but no ad unit rendered and Google was never asked. The slot ids are probably unset (VITE_ADSENSE_SLOT_LEADERBOARD / _SIDEBAR), so the slots fall back to the "Your Ad Here" placeholder.';
  }
  return 'Slots are on the page but Google has not answered yet. Give it a few seconds and run this again; if it never answers, check the Network tab for requests to pagead2.googlesyndication.com.';
}
