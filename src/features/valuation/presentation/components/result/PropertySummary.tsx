import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyValuation } from '../../../domain/valuation';
import { presentExtraRooms, type ExtraRoomField } from '../../../domain/valuationReport';

/** English defaults of the extra room labels (key: `valuation:result.<field>`). */
const ROOM_DEFAULTS: Record<ExtraRoomField, string> = {
  livingRooms: 'Living rooms', kitchens: 'Kitchens', diningRooms: 'Dining rooms',
  toilets: 'Toilets (WC)', storageRooms: 'Storage rooms', offices: 'Office / study',
};

interface PropertySummaryProps {
  valuation: PropertyValuation;
}

/** What was valued: place, type, size, rooms and condition. */
const PropertySummary: React.FC<PropertySummaryProps> = ({ valuation }) => {
  const { t } = useTranslation(['valuation']);
  return (
    <div className="bg-neutral-50 rounded-xl p-4 border border-neutral-200">
      <h4 className="text-sm font-semibold text-neutral-700 mb-3">
        {t('valuation:result.propertySummary')}
      </h4>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        <div>
          <span className="text-neutral-500">{t('valuation:result.location')}:</span>
          <p className="font-medium text-neutral-800">{valuation.city}, {valuation.country}</p>
        </div>
        <div>
          <span className="text-neutral-500">{t('valuation:result.type')}:</span>
          <p className="font-medium text-neutral-800 capitalize">{valuation.propertyType}</p>
        </div>
        <div>
          <span className="text-neutral-500">{t('valuation:result.size')}:</span>
          <p className="font-medium text-neutral-800">{valuation.sqft} m²</p>
        </div>
        <div>
          <span className="text-neutral-500">{t('valuation:result.bedrooms')}:</span>
          <p className="font-medium text-neutral-800">{valuation.beds}</p>
        </div>
        <div>
          <span className="text-neutral-500">{t('valuation:result.bathrooms')}:</span>
          <p className="font-medium text-neutral-800">{valuation.baths}</p>
        </div>
        {presentExtraRooms(valuation).map(({ field, value }) => (
          <div key={field}>
            <span className="text-neutral-500">{t(`valuation:result.${field}`, ROOM_DEFAULTS[field])}:</span>
            <p className="font-medium text-neutral-800">{value}</p>
          </div>
        ))}
        {valuation.condition && (
          <div>
            <span className="text-neutral-500">{t('valuation:result.condition')}:</span>
            <p className="font-medium text-neutral-800 capitalize">{valuation.condition}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertySummary;
