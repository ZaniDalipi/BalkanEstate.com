import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Filters } from '@/src/shared/types/models';
import { PROPERTY_TYPE_OPTIONS } from '@/shared/constants/propertyTypes';
import { choiceClass } from './quickFilterStyles';

type PropertyTypeFilter = Filters['propertyType'];

interface PropertyTypeQuickPanelProps {
  value: PropertyTypeFilter;
  onChange: (value: PropertyTypeFilter) => void;
  /** The types this page lists; every type when left out. */
  types?: readonly PropertyTypeFilter[];
}

/** Every property type in an even grid, one tap each; the choice applies at once. */
const PropertyTypeQuickPanel: React.FC<PropertyTypeQuickPanelProps> = ({ value, onChange, types }) => {
  const { t } = useTranslation('search');
  const options: { value: PropertyTypeFilter; label: string }[] = [
    { value: 'any', label: t('propertyTypes.any', 'Any') },
    ...PROPERTY_TYPE_OPTIONS.filter((option) => !types || types.includes(option.value as PropertyTypeFilter)).map((option) => ({
      value: option.value as PropertyTypeFilter,
      label: t(option.labelKey, option.fallback),
    })),
  ];

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-neutral-800">{t('filters.propertyType', 'Property Type')}</legend>
      <div className="grid grid-cols-3 gap-1.5">
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={value === option.value}
            onClick={() => onChange(value === option.value ? 'any' : option.value)}
            className={choiceClass(value === option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
};

export default PropertyTypeQuickPanel;
