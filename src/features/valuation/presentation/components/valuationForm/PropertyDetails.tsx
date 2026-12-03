import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { parseSize, ROOM_FIELDS, totalRooms, type RoomField, type ValuationFormValues } from '../../../domain/valuationForm';
import type { SetFormValue } from '../../hooks/useValuationForm';
import RoomCounter from './RoomCounter';

/** Translation key and English default of each room counter. */
const ROOM_LABELS: Record<RoomField, [string, string?]> = {
  beds: ['valuation:form.bedrooms'],
  baths: ['valuation:form.bathrooms'],
  livingRooms: ['valuation:form.livingRooms', 'Living rooms'],
  kitchens: ['valuation:form.kitchens', 'Kitchens'],
  diningRooms: ['valuation:form.diningRooms', 'Dining rooms'],
  toilets: ['valuation:form.toilets', 'Toilets (WC)'],
  storageRooms: ['valuation:form.storageRooms', 'Storage rooms'],
  offices: ['valuation:form.offices', 'Office / study'],
};

interface PropertyDetailsProps {
  values: ValuationFormValues;
  set: SetFormValue;
}

/** Section 3: size and every room type, as identical counters. */
const PropertyDetails: React.FC<PropertyDetailsProps> = ({ values, set }) => {
  const { t } = useTranslation(['valuation']);
  return (
  <div className="space-y-4">
    <div className="flex items-center gap-2 mb-4">
      <SoftIcon name="clipboard" className="w-8 h-8" />
      <h3 className="text-lg font-bold text-neutral-800">{t('valuation:form.detailsSection', 'Property Details')}</h3>
    </div>

    {/* Size */}
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-neutral-700">
        {t('valuation:form.size')} <span className="text-red-500">*</span>
      </label>
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={values.sqft}
          onChange={(e) => set('sqft', parseSize(e.target.value))}
          placeholder="80"
          className="block w-full pl-4 pr-12 py-3 text-base border-2 border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-neutral-50/50"
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500 font-medium bg-neutral-100 px-2 py-0.5 rounded">m²</span>
      </div>
    </div>

    {/* Rooms — bedrooms, bathrooms, living rooms and every other room type */}
    <div className="space-y-3">
      <div className="flex items-baseline justify-between">
        <label className="block text-sm font-semibold text-neutral-700">
          {t('valuation:form.roomsSection', 'Rooms')}
        </label>
        <span className="text-xs text-neutral-400">
          {t('valuation:form.roomsTotal', '{{count}} rooms total', {
            count: totalRooms(values),
          })}
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {ROOM_FIELDS.map((field) => (
          <RoomCounter key={field} label={t(...ROOM_LABELS[field])} value={values[field]} onChange={n => set(field, n)} />
        ))}
      </div>
    </div>
  </div>
  );
};

export default PropertyDetails;
