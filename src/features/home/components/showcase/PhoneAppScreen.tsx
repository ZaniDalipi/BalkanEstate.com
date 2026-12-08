import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/types';
import { BrandWordmark } from '@/src/shared/components/brand/BrandWordmark';
import { PhoneListingCard } from './PhoneListingCard';
import { PhoneTabBar } from './PhoneTabBar';
import { availableDeals, phoneListings, type PhoneDeal } from './phoneListings';

interface PhoneAppScreenProps {
  properties: readonly Property[];
  isLoading: boolean;
  onOpenProperty: (property: Property) => void;
  onSearch: () => void;
}

const SKELETON = 'rounded-xl bg-slate-100 animate-shimmer motion-reduce:animate-none';

/**
 * The BalkanEstateAI app on the showcase phone: the logo, search, Buy / Rent,
 * a feed of the site's real featured listings and the tab bar. Tapping a
 * listing opens it; tapping search opens the search page.
 */
export const PhoneAppScreen: React.FC<PhoneAppScreenProps> = ({ properties, isLoading, onOpenProperty, onSearch }) => {
  const { t } = useTranslation(['home']);
  const deals = useMemo(() => availableDeals(properties), [properties]);
  const [chosen, setChosen] = useState<PhoneDeal>('buy');
  const deal = deals.includes(chosen) ? chosen : deals[0] ?? 'buy';
  const listings = useMemo(() => phoneListings(properties, deal), [properties, deal]);

  return (
    <div className="flex h-full w-full flex-col bg-slate-50">
      <div aria-hidden="true" className="flex items-center justify-between px-5 pb-1 pt-2 text-[8px] font-semibold text-slate-900">
        <span>9:41</span>
        <span className="h-[7px] w-3.5 rounded-[2px] border border-slate-900/50 p-px"><span className="block h-full w-full rounded-[1px] bg-slate-900" /></span>
      </div>
      <div className="flex items-center justify-between px-3 pb-1.5 pt-1">
        <BrandWordmark className="text-[11px]" iconClassName="w-4 h-4" />
      </div>
      <div className="px-3 pb-1.5">
        <button type="button" onClick={onSearch} className="flex min-h-[28px] w-full items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-left shadow-sm active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <svg className="h-3 w-3 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="M20 20l-4.5-4.5" strokeLinecap="round" /></svg>
          <span className="text-[8px] text-slate-400">{t('home:ui.appShowcaseSection.searchBalkans', 'Search Balkans...')}</span>
        </button>
      </div>
      {deals.length > 1 && (
        <div className="flex gap-1.5 px-3 pb-2" role="group">
          {deals.map((d) => (
            <button key={d} type="button" aria-pressed={deal === d} onClick={() => setChosen(d)} className={`rounded-full px-2.5 py-1 text-[7px] font-semibold transition-colors ${deal === d ? 'bg-primary text-white' : 'border border-slate-200 bg-white text-slate-600'}`}>
              {d === 'buy' ? t('home:ui.appShowcaseSection.buy', 'Buy') : t('home:ui.appShowcaseSection.rent', 'Rent')}
            </button>
          ))}
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-2" aria-busy={isLoading}>
        {isLoading
          ? [0, 1].map((i) => <div key={i} className={`${SKELETON} aspect-[16/12]`} />)
          : listings.map((p) => (
              <div key={p.id} className="animate-fade-in motion-reduce:animate-none">
                <PhoneListingCard property={p} onOpen={() => onOpenProperty(p)} />
              </div>
            ))}
      </div>
      <PhoneTabBar />
    </div>
  );
};
