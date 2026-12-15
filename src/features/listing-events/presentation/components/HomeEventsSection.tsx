import React from 'react';
import { useTranslation } from 'react-i18next';
import { toIntlLocale } from '@/src/shared/utils/intlLocale';
import { formatDMY } from '@/src/shared/utils/dmyDate';
import { useOpenHousesThisWeek } from '../hooks/useListingEventsFeed';
import { HOME_AUCTION_DAYS, useUpcomingAuctions } from '../hooks/useUpcomingAuctions';
import { thisWeekRange } from '../../domain/thisWeekRange';
import HomeEventRow from './HomeEventRow';

interface HomeEventsSectionProps {
  /** The visitor's country filter, when they have one. */
  country?: string;
  /** Open search with this week's open houses. */
  onSeeAll: () => void;
  /** Open search with homes going to auction. */
  onSeeAllAuctions: () => void;
}

/** "Mon 16/11/2026 – Sun 22/11/2026": today until the end of this week. */
function weekLabel(lang: string, now: Date): string {
  const { from, to } = thisWeekRange(now);
  const lastDay = new Date(to.getTime() - 1);
  const weekday = new Intl.DateTimeFormat(toIntlLocale(lang), { weekday: 'short' });
  const fmt = (d: Date) => `${weekday.format(d)} ${formatDMY(d)}`;
  return from.toDateString() === lastDay.toDateString() ? fmt(from) : `${fmt(from)} – ${fmt(lastDay)}`;
}

/**
 * Landing page: open houses this week (now until Sunday night) and auctions
 * coming up, soonest first. Each row hides itself when it has nothing.
 */
const HomeEventsSection: React.FC<HomeEventsSectionProps> = ({ country, onSeeAll, onSeeAllAuctions }) => {
  const { t, i18n } = useTranslation('property');
  const openHouses = useOpenHousesThisWeek(country);
  const auctions = useUpcomingAuctions(country);

  return (
    <>
      <HomeEventRow
        id="home-events-title"
        kind="openHouse"
        title={t('listingEvents.homeWeekTitle', { defaultValue: 'Open houses this week' })}
        subtitle={t('listingEvents.homeWeekSubtitle', { range: weekLabel(i18n.language, new Date()), defaultValue: '{{range}} · drop by, no appointment needed.' })}
        listings={openHouses.data}
        isLoading={openHouses.isLoading}
        onSeeAll={onSeeAll}
      />
      <HomeEventRow
        id="home-auctions-title"
        kind="auction"
        title={t('listingEvents.homeAuctionsTitle', { defaultValue: 'Auctions coming up' })}
        subtitle={t('listingEvents.homeAuctionsSubtitle', { count: HOME_AUCTION_DAYS, defaultValue: 'Homes going to auction in the next {{count}} days, soonest first.' })}
        listings={auctions.data}
        isLoading={auctions.isLoading}
        onSeeAll={onSeeAllAuctions}
      />
    </>
  );
};

export default HomeEventsSection;
