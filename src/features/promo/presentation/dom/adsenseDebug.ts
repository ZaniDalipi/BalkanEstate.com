/**
 * Console diagnostic for the AdSense connection.
 *
 * Run `__adsenseDebug()` in the browser console on any page with an ad slot.
 * It reports each link in the chain separately, so a slot that shows nothing
 * can be told apart from a slot that asked Google and got no ad back — the
 * two look identical on screen but mean completely different things.
 */
import { adsenseVerdict, type AdsenseFacts, type SlotReport } from '../../domain/adsenseVerdict';

/**
 * Running tally of what AdSense answered.
 *
 * Needed because an unfilled slot removes its own <ins> and falls back to the
 * "Your Ad Here" placeholder — so by the time anyone runs the diagnostic, the
 * evidence that Google *was* asked and *did* answer has gone from the DOM.
 * Without this, "no ad unit configured" and "Google had no ad" look identical.
 */
const outcomes = { filled: 0, unfilled: 0 };

/** Called by NetworkAd each time AdSense reports on a slot. */
export const recordNetworkAdOutcome = (status: 'filled' | 'unfilled') => {
  outcomes[status] += 1;
};

export interface AdsenseDebugReport extends AdsenseFacts {
  verdict: string;
}

const readFacts = (): AdsenseFacts => {
  const w = window as unknown as {
    adsbygoogle?: unknown[] & { pauseAdRequests?: number; loaded?: boolean };
  };
  const queue = w.adsbygoogle;

  // The real tag replaces the plain array push with its own function, so a
  // non-native push is the most reliable sign the script actually ran.
  const tagLoaded =
    !!queue && (queue.loaded === true || (typeof queue.push === 'function' && queue.push !== Array.prototype.push));

  const slots: SlotReport[] = [...document.querySelectorAll('ins.adsbygoogle')].map(el => {
    const rect = el.getBoundingClientRect();
    return {
      client: el.getAttribute('data-ad-client'),
      slot: el.getAttribute('data-ad-slot'),
      adStatus: el.getAttribute('data-ad-status'),
      claimed: !!el.getAttribute('data-adsbygoogle-status'),
      testMode: el.getAttribute('data-adtest') === 'on',
      size: `${Math.round(rect.width)}x${Math.round(rect.height)}`,
    };
  });

  const pauseAdRequests = queue ? (queue.pauseAdRequests ?? 0) : ('no queue' as const);
  return { tagLoaded, pauseAdRequests, slots, answered: { ...outcomes } };
};

/**
 * Exposes `__adsenseDebug()` on the window.
 *
 * Available while developing, and on any deployed build by adding `?adsdebug=1`
 * to the URL — the connection can only really be checked on the live domain,
 * since AdSense does not serve to localhost. It only reads DOM and window
 * state, so there is nothing to abuse; it stays behind the flag to keep the
 * global namespace clean for ordinary visitors.
 */
export const installAdsenseDebug = () => {
  if (typeof window === 'undefined') return;
  const requested = window.location.search.includes('adsdebug');
  if (!import.meta.env.DEV && !requested) return;
  (window as unknown as { __adsenseDebug: () => AdsenseDebugReport }).__adsenseDebug = () => {
    const facts = readFacts();
    const report = { ...facts, verdict: adsenseVerdict(facts) };
    // eslint-disable-next-line no-console
    console.log('%cAdSense', 'font-weight:bold', report.verdict, report);
    return report;
  };
};
