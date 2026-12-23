import React from 'react';
import AdSlot from './slot/Slot';
import type { AdPage } from '../../domain/promoTypes';
import { DEFAULT_EVERY, DEFAULT_MAX, FIRST_IN_FEED_INDEX, inFeedBreaks } from '../../domain/inFeed';

interface InFeedAdProps {
  page: AdPage;
  /** Which banner within the `in-content` placement this slot draws from. */
  index: number;
}

/**
 * One ad sitting in a listing grid, between the cards.
 *
 * It spans every column, so it reads as a break in the feed rather than
 * something pretending to be a listing — cards and ads look alike enough that
 * an ad shaped like a listing is genuinely misleading.
 *
 * `hidePlaceholder` is set deliberately: the "Your Ad Here" card is right on a
 * page about advertising, but three of them interleaved with someone's search
 * results just looks broken. With nothing to show, the slot disappears.
 */
export const InFeedAd: React.FC<InFeedAdProps> = ({ page, index }) => (
  <div style={{ gridColumn: '1 / -1' }} className="my-1">
    <AdSlot page={page} placement="in-content" index={index} format="leaderboard" hidePlaceholder />
  </div>
);

/**
 * Splices in-feed ads into a list of listing cards (see `inFeedBreaks` for
 * where they go). Returns a new array for the grid to render, so a call site
 * only changes from `items.map(...)` to `interleaveInFeedAds(items.map(...), page)`.
 */
export function interleaveInFeedAds(
  cards: React.ReactNode[],
  page: AdPage,
  { every = DEFAULT_EVERY, max = DEFAULT_MAX }: { every?: number; max?: number } = {},
): React.ReactNode[] {
  const breaks = inFeedBreaks(cards.length, every, max);
  if (breaks.length === 0) return cards;

  const out: React.ReactNode[] = [];
  cards.forEach((card, i) => {
    out.push(card);
    const placed = breaks.indexOf(i);
    if (placed >= 0) out.push(<InFeedAd key={`in-feed-ad-${placed}`} page={page} index={FIRST_IN_FEED_INDEX + placed} />);
  });
  return out;
}

export default InFeedAd;
