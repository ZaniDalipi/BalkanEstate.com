import React from 'react';
import { useTranslation } from 'react-i18next';
import { ScaleIcon } from '@/src/shared/icons';

interface CompareButtonProps {
  isInComparison: boolean;
  onClick: (e: React.MouseEvent) => void;
}

/** Adds the listing to, or removes it from, the comparison. */
const CompareButton: React.FC<CompareButtonProps> = ({ isInComparison, onClick }) => {
  const { t } = useTranslation('property');
  return (
    <button
      onClick={onClick}
      className={`mt-2.5 flex items-center justify-center gap-1.5 h-10 px-4 rounded-full text-[13px] font-medium transition-colors duration-200 w-full touch-manipulation focus:outline-none active:scale-[0.98] ${
        isInComparison ? 'bg-primary text-white' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
      }`}
      aria-pressed={isInComparison}
    >
      <ScaleIcon className="w-4 h-4" aria-hidden="true" />
      <span>{isInComparison ? t('property:actions.removeFromCompare') : t('property:actions.addToCompare')}</span>
    </button>
  );
};

export default CompareButton;
