import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { PropertyType } from '../../../domain/valuation';

// Property type icons
const PROPERTY_TYPE_ICONS: Record<PropertyType, SoftIconName> = {
  apartment: 'building',
  house: 'home',
  villa: 'landmark',
  'luxury-villa': 'crown',
  land: 'tree',
  other: 'houses',
};
const PropertyTypeIcon: React.FC<{ type: PropertyType; className?: string }> = ({ type, className = 'w-8 h-8' }) => (
  <SoftIcon name={PROPERTY_TYPE_ICONS[type] ?? 'home'} className={className} />
);

/** The types offered, in order (luxury villas are valued as villas). */
const TYPES: PropertyType[] = ['apartment', 'house', 'villa', 'land', 'other'];

interface PropertyTypePickerProps {
  value: PropertyType;
  onChange: (type: PropertyType) => void;
}

/** Section 2: what kind of property it is. */
const PropertyTypePicker: React.FC<PropertyTypePickerProps> = ({ value, onChange }) => {
  const { t } = useTranslation(['valuation']);
  const propertyTypes = TYPES.map(type => ({ value: type, label: t(`valuation:propertyTypes.${type}`) }));
  return (
  <div className="space-y-3">
    <div className="flex items-center gap-2 mb-4">
      <SoftIcon name="building" className="w-8 h-8" />
      <h3 className="text-lg font-bold text-neutral-800">{t('valuation:form.propertyType')}</h3>
    </div>

    <div className="grid grid-cols-5 gap-2">
      {propertyTypes.map((type) => (
        <button
          key={type.value}
          type="button"
          onClick={() => onChange(type.value)}
          className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all ${
            value === type.value
              ? 'bg-primary/10 border-primary text-primary shadow-md'
              : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary/50 hover:bg-neutral-50'
          }`}
        >
          <PropertyTypeIcon type={type.value} className={`w-8 h-8 ${value === type.value ? '' : 'opacity-70'}`} />
          <span className="text-xs font-semibold">{type.label}</span>
        </button>
      ))}
    </div>
  </div>
  );
};

export default PropertyTypePicker;
