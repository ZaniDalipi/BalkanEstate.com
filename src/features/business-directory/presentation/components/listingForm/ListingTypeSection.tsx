import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ListingType } from '@/src/shared/types/businessListing.types';
import { Animated } from '@/src/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import { SECTION_CARD, SECTION_TITLE } from './formStyles';

interface ListingTypeSectionProps {
  value: ListingType;
  onChange: (type: ListingType) => void;
  /** Whether the chosen button is marked pressed (the create form does). */
  ariaPressed: boolean;
}

const OPTIONS = [
  { type: 'business', icon: 'store', on: 'border-primary bg-primary/5 shadow-md shadow-primary/10', text: 'text-primary', desc: 'form.typeDescBusiness' },
  { type: 'individual', icon: 'user', on: 'border-violet-500 bg-violet-50 shadow-md shadow-violet-500/10', text: 'text-violet-600', desc: 'form.typeDescIndividual' },
] as const;

/** Business or individual. */
const ListingTypeSection: React.FC<ListingTypeSectionProps> = ({ value, onChange, ariaPressed }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <Animated variant="fadeInUp">
      <div className={SECTION_CARD}>
        <h2 className={`${SECTION_TITLE} mb-4`}>{t('form.sections.type')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {OPTIONS.map(option => {
            const selected = value === option.type;
            return (
              <button
                key={option.type}
                type="button"
                onClick={() => onChange(option.type)}
                aria-pressed={ariaPressed ? selected : undefined}
                className={`flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 ${
                  selected ? option.on : 'border-neutral-200 hover:border-neutral-300 bg-white'
                }`}
              >
                <SoftIcon name={option.icon} className={`w-12 h-12 ${selected ? '' : 'opacity-60'}`} />
                <span className={`font-semibold text-sm ${selected ? option.text : 'text-neutral-600'}`}>
                  {t(`types.${option.type}`)}
                </span>
                <span className="text-xs text-neutral-400 text-center">{t(option.desc)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Animated>
  );
};

export default ListingTypeSection;
