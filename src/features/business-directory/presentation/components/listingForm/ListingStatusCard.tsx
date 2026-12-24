import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import { SECTION_CARD, SECTION_TITLE } from './formStyles';

/** Edit form only: whether the listing shows in the directory. */
const ListingStatusCard: React.FC<{ isActive: boolean; onToggle: () => void }> = ({ isActive, onToggle }) => {
  const { t } = useTranslation('businessDirectory');
  return (
    <Animated variant="fadeInUp">
      <div className={SECTION_CARD}>
        <div className="flex items-center justify-between">
          <div>
            <h2 className={SECTION_TITLE}>{t('edit.status', { defaultValue: 'Listing Status' })}</h2>
            <p className="text-sm text-neutral-500 mt-0.5">
              {isActive
                ? t('edit.statusActiveDesc', { defaultValue: 'Your listing is visible to everyone' })
                : t('edit.statusInactiveDesc', { defaultValue: 'Your listing is hidden from the directory' })}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggle}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 ${
              isActive ? 'bg-emerald-500' : 'bg-neutral-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                isActive ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>
    </Animated>
  );
};

export default ListingStatusCard;
