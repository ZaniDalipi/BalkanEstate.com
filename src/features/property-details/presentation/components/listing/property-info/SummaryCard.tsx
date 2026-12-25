import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types/models';
import type { AttributeEntry } from '@/src/shared/property/typeAttributes';
import { SoftIcon } from '@/src/shared/illustrations';
import { PriceLine } from './PriceLine';
import { AddressCard } from './AddressCard';
import { TypeCards } from './TypeCards';
import { HeadlineStats } from './HeadlineStats';

/** The top card: sold notice, title, listing id, price, address, type and the headline stats. */
export const SummaryCard: React.FC<{ property: Property; headlineStats: AttributeEntry[] }> = ({ property, headlineStats }) => {
  const { t } = useTranslation(['property', 'agents']);

  return (
    <div className="relative bg-white/80 backdrop-blur-md rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/60 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />
      <div className="relative p-6">
        {property.status === 'sold' && (
          <div className="mb-4 p-4 bg-gradient-to-r from-neutral-100 to-neutral-200 border-l-4 border-neutral-600 rounded-lg">
            <div className="flex items-center gap-2">
              <SoftIcon name="check" className="w-7 h-7" />
              <span className="font-bold text-lg text-neutral-800">{t('actions.propertySold')}</span>
            </div>
            <p className="text-sm text-neutral-600 mt-1">
              {t('details.soldMessage')}
            </p>
          </div>
        )}

        {property.title && (
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-neutral-900 mb-2">
            {property.title}
          </h1>
        )}

        {property.propertyId && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium bg-neutral-100 text-neutral-600 mb-2">
            <SoftIcon name="tag" className="w-4 h-4" />
            ID: {property.propertyId}
          </span>
        )}

        <PriceLine property={property} />
        <AddressCard property={property} />
        {property.propertyType && <TypeCards property={property} />}
        <HeadlineStats stats={headlineStats} sqft={property.sqft} />
      </div>
    </div>
  );
};
