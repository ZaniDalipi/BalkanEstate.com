import React from 'react';
import { useTranslation } from 'react-i18next';
import { BUSINESS_CATEGORIES, type BusinessCategory } from '@/src/shared/types/businessListing.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { categoryIcon } from '../categoryStyle';
import CustomCategorySuggestions, { CUSTOM_CATEGORY_SUGGESTIONS_ID } from '../CustomCategorySuggestions';
import { FIELD_LABEL, inputClasses } from './formStyles';
import type { FieldErrorKey } from '../../../domain/listingForm';

interface CategoryPickerProps {
  category: BusinessCategory | '';
  customCategory: string;
  onPick: (category: BusinessCategory) => void;
  onChange: React.ChangeEventHandler<HTMLInputElement>;
  fieldError: FieldErrorKey | null;
  gridRef: React.RefObject<HTMLDivElement>;
  idPrefix: string;
}

/** The category grid, and the owner's own words when it is "other". */
const CategoryPicker: React.FC<CategoryPickerProps> = ({ category, customCategory, onPick, onChange, fieldError, gridRef, idPrefix }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-2">
        {t('form.fields.category')} <span className="text-red-500">*</span>
      </label>
      <div
        ref={gridRef}
        className={`grid grid-cols-3 sm:grid-cols-4 gap-2 p-1 rounded-xl ${
          fieldError === 'category' ? 'ring-2 ring-red-200 bg-red-50/30' : ''
        }`}
      >
        {BUSINESS_CATEGORIES.map(cat => (
          <button
            key={cat}
            type="button"
            onClick={() => onPick(cat)}
            className={`flex flex-col items-center gap-1 p-2.5 rounded-xl text-xs font-medium transition-all duration-200 border ${
              category === cat
                ? 'border-primary bg-primary/5 text-primary shadow-sm'
                : 'border-neutral-200 text-neutral-600 hover:border-primary/30 hover:bg-neutral-50'
            }`}
          >
            <SoftIcon name={categoryIcon(cat)} className="w-7 h-7" />
            <span className="text-center leading-tight">{t(`categories.${cat}`)}</span>
          </button>
        ))}
      </div>
      {category === 'other' && (
        <div className="mt-3">
          <label htmlFor={`${idPrefix}customCategory`} className={FIELD_LABEL}>
            {t('form.fields.customCategory', 'Specify your category')} <span className="text-red-500">*</span>
          </label>
          <input
            id={`${idPrefix}customCategory`}
            name="customCategory"
            list={CUSTOM_CATEGORY_SUGGESTIONS_ID}
            autoComplete="off"
            type="text"
            value={customCategory}
            onChange={onChange}
            maxLength={100}
            className={inputClasses(fieldError)}
            placeholder={t('form.placeholders.customCategory', 'e.g. Property Management, Solar Energy...')}
          />
          <CustomCategorySuggestions />
        </div>
      )}
    </div>
  );
};

export default CategoryPicker;
