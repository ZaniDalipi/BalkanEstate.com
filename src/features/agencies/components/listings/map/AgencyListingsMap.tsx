import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useInView } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyListingArea, AgencyListingCounts } from '@/src/shared/types/agency.types';
import { countOf } from '../../../domain/agencyListings';
import AgencyMapCanvas from './AgencyMapCanvas';

interface AgencyListingsMapProps {
  agencyId: string;
  area: AgencyListingArea;
  counts: AgencyListingCounts;
}

const SHIMMER = 'animate-shimmer motion-reduce:animate-none bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%]';

/** Where all the agency's listings are. The map is loaded when it is about to be scrolled into view. */
const AgencyListingsMap: React.FC<AgencyListingsMapProps> = ({ agencyId, area, counts }) => {
  const { t } = useTranslation('agencyDetails');
  const frame = useRef<HTMLDivElement>(null);
  const isNear = useInView(frame, { once: true, margin: '300px 0px' });
  const active = countOf(counts, 'active');
  const sold = countOf(counts, 'sold');
  const rented = countOf(counts, 'rented');

  const legend = [
    { colour: 'bg-emerald-500', count: active, label: t('properties.activeCount', { count: active, defaultValue: '{{count}} active' }) },
    { colour: 'bg-red-500', count: sold, label: t('properties.soldCount', { count: sold, defaultValue: '{{count}} sold' }) },
    { colour: 'bg-orange-500', count: rented, label: `${t('properties.rented', 'Rented')} (${rented})` },
  ].filter(({ count }) => count > 0);

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 mb-8 border border-slate-100">
      <div className="flex items-center gap-3 mb-6">
        <SoftIcon name="mapGrid" className="w-10 h-10 flex-shrink-0" />
        <h2 className="text-xl font-bold text-slate-900">{t('properties.map', 'Properties Map')}</h2>
      </div>
      <div ref={frame} className="rounded-xl overflow-hidden shadow-lg border border-slate-200 h-[400px] md:h-[500px]">
        {isNear ? <AgencyMapCanvas agencyId={agencyId} area={area} /> : <div className={`h-full ${SHIMMER}`} />}
      </div>
      <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
        {legend.map(({ colour, label }) => (
          <li key={colour} className="flex items-center gap-2 text-slate-600">
            <span className={`w-4 h-4 rounded-full ${colour}`} />
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AgencyListingsMap;
