import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { Furnishing, ViewType } from '../../../domain/valuation';
import { AMENITY_FIELDS, parseOptionalInt, toggleView, type AmenityField, type ValuationFormValues } from '../../../domain/valuationForm';
import type { SetFormValue } from '../../hooks/useValuationForm';

// Amenity icons
const AMENITY_ICONS: Record<string, SoftIconName> = {
  balcony: 'balcony',
  garden: 'leaf',
  elevator: 'elevator',
  parking: 'car',
  pool: 'pool',
};
const AmenityIcon: React.FC<{ type: string; className?: string }> = ({ type, className = 'w-6 h-6' }) =>
  AMENITY_ICONS[type] ? <SoftIcon name={AMENITY_ICONS[type]} className={className} /> : <span />;

/** Each amenity's icon and the key under `valuation:amenities.` */
const AMENITY_META: Record<AmenityField, string> = {
  hasBalcony: 'balcony', hasGarden: 'garden', hasElevator: 'elevator', hasParking: 'parking', hasPool: 'pool',
};
const VIEWS: ViewType[] = ['sea', 'mountain', 'city', 'park', 'garden', 'street'];
const FURNISHINGS: [Furnishing, string][] = [['furnished', 'furnished'], ['semi-furnished', 'semiFurnished'], ['unfurnished', 'unfurnished']];

interface AdvancedOptionsProps {
  values: ValuationFormValues;
  set: SetFormValue;
}

/** The optional details: age, floor, views, furnishing and amenities. */
const AdvancedOptions: React.FC<AdvancedOptionsProps> = ({ values, set }) => {
  const { t } = useTranslation(['valuation']);
  const views = VIEWS.map(v => ({ value: v, label: t(`valuation:views.${v}`) }));
  const furnishings = FURNISHINGS.map(([v, key]) => ({ value: v, label: t(`valuation:furnishing.${key}`) }));
  const amenities = AMENITY_FIELDS.map(key => ({
    key, value: values[key], label: t(`valuation:amenities.${AMENITY_META[key]}`), icon: AMENITY_META[key],
  }));
  return (
    <>
      {/* Year Built */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-neutral-700">
          {t('valuation:form.yearBuilt')}
        </label>
        <input
          type="number"
          value={values.yearBuilt || ''}
          onChange={(e) => set('yearBuilt', parseOptionalInt(e.target.value))}
          min={1800}
          max={new Date().getFullYear()}
          placeholder={t('valuation:form.yearBuiltPlaceholder')}
          className="block w-full py-3 px-4 text-base border-2 border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-neutral-50/50"
        />
      </div>

      {/* Floor Number (for apartments) */}
      {values.propertyType === 'apartment' && (
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-neutral-700">
              {t('valuation:form.floorNumber')}
            </label>
            <input
              type="number"
              value={values.floorNumber ?? ''}
              onChange={(e) => set('floorNumber', parseOptionalInt(e.target.value))}
              min={0}
              max={100}
              placeholder="e.g. 3"
              className="block w-full py-3 px-4 text-base border-2 border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-neutral-50/50"
            />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-semibold text-neutral-700">
              {t('valuation:form.totalFloors')}
            </label>
            <input
              type="number"
              value={values.totalFloors ?? ''}
              onChange={(e) => set('totalFloors', parseOptionalInt(e.target.value))}
              min={1}
              max={100}
              placeholder="e.g. 10"
              className="block w-full py-3 px-4 text-base border-2 border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary bg-neutral-50/50"
            />
          </div>
        </div>
      )}

      {/* View Type (Multi-select) */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-neutral-700">
          {t('valuation:form.viewType')} <span className="text-xs text-neutral-400 font-normal ml-1">{t('valuation:ui.valuationForm.multiSelect', '(multi-select)')}</span>
        </label>
        <div className="flex flex-wrap gap-2">
          {views.map((v) => (
            <button
              key={v.value}
              type="button"
              onClick={() => set('viewTypes', toggleView(values.viewTypes, v.value))}
              className={`px-4 py-2.5 text-sm font-medium rounded-full border-2 transition-all ${
                values.viewTypes.includes(v.value)
                  ? 'bg-primary text-white border-primary shadow-md'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary/50'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Furnishing */}
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-neutral-700">
          {t('valuation:form.furnishing')}
        </label>
        <div className="grid grid-cols-3 gap-2">
          {furnishings.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => set('furnishing', values.furnishing === f.value ? undefined : f.value)}
              className={`px-4 py-3 text-sm font-medium rounded-xl border-2 transition-all ${
                values.furnishing === f.value
                  ? 'bg-primary text-white border-primary shadow-md'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary/50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Amenities */}
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-neutral-700">
          {t('valuation:form.amenities')}
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {amenities.map((amenity) => (
            <button
              key={amenity.key}
              type="button"
              onClick={() => set(amenity.key, !amenity.value)}
              className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
                amenity.value
                  ? 'bg-primary/10 border-primary text-primary shadow-md'
                  : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary/50'
              }`}
            >
              <AmenityIcon type={amenity.icon} className={`w-6 h-6 ${amenity.value ? '' : 'opacity-70'}`} />
              <span className="text-xs font-semibold">{amenity.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
};

export default AdvancedOptions;
