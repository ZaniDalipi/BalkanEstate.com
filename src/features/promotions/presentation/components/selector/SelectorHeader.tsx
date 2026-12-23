import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PromotionTierType } from '../../../domain/promotionTypes';
import { extensionTierStyles, type ExtensionTierStyle } from './tierStyles';

interface SelectorHeaderProps {
  inModal: boolean;
  isExtension: boolean;
  focusUrgent: boolean;
  alreadyHasUrgent: boolean;
  currentTier?: PromotionTierType;
  currentEndDate?: Date;
  newEndDate: () => Date;
  extStyle: ExtensionTierStyle;
}

const shortDate = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** The picker's heading: adding the urgent badge, extending, or promoting. */
const SelectorHeader: React.FC<SelectorHeaderProps> = ({ inModal, isExtension, focusUrgent, alreadyHasUrgent, currentTier, currentEndDate, newEndDate, extStyle }) => {
  const { t } = useTranslation(['common']);
  const titleSize = inModal ? 'text-xl md:text-2xl' : 'text-3xl md:text-4xl';

  if (focusUrgent) {
    const current = currentTier ? extensionTierStyles[currentTier] : null;
    return (
      <div className={`text-center ${inModal ? 'mb-6' : 'mb-10'}`}>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-red-500 text-white text-sm font-semibold mb-4 shadow-lg">
          <SoftIcon name="flame" className="w-5 h-5" />
          <span>{t('common:promotions.addUrgentBadge')}</span>
        </div>
        <SoftIcon name="flame" className="inline-block w-14 h-14 mb-4" />
        <h2 className={`${titleSize} font-bold text-gray-900 mb-3`}>
          {alreadyHasUrgent ? t('common:promotions.upgradePromotion') : t('common:promotions.addUrgentBadge')}
        </h2>
        <p className={`text-neutral-600 ${inModal ? 'text-sm' : 'text-base'} max-w-xl mx-auto mb-4`}>
          {alreadyHasUrgent ? t('common:promotions.alreadyHasUrgentDescription') : t('common:promotions.urgentBadgeDescription')}
        </p>
        {current && (
          <div className={`inline-flex items-center gap-3 ${current.lightBg} border ${current.border} rounded-xl px-5 py-3 shadow-sm`}>
            <div className="text-left">
              <p className="text-xs text-gray-500 uppercase tracking-wide">{t('common:promotions.currentPlan')}</p>
              <p className={`text-lg font-bold ${current.text}`}>{current.tierName}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (isExtension) {
    return (
      <div className={`text-center ${inModal ? 'mb-6' : 'mb-10'}`}>
        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full ${extStyle.headerGradient} text-white text-sm font-semibold mb-4 shadow-lg`}>
          <span>{extStyle.tierName} {t('common:promotions.promotion')}</span>
        </div>
        <SoftIcon name="clock" className="inline-block w-14 h-14 mb-4" />
        <h2 className={`${titleSize} font-bold text-gray-900 mb-3`}>{t('common:promotions.extendPromotion')}</h2>
        <div className={`inline-flex items-center gap-4 ${extStyle.lightBg} border ${extStyle.border} rounded-xl px-5 py-3 shadow-sm`}>
          <div className="text-left">
            <p className="text-xs text-gray-500 uppercase tracking-wide">{t('common:promotions.currentEndDate')}</p>
            <p className="text-lg font-bold text-gray-900">{currentEndDate ? shortDate(new Date(currentEndDate)) : 'N/A'}</p>
          </div>
          <div className={`w-px h-10 ${extStyle.headerGradient}`}></div>
          <div className="text-left">
            <p className="text-xs text-gray-500 uppercase tracking-wide">{t('common:promotions.newEndDate')}</p>
            <p className={`text-lg font-bold ${extStyle.text}`}>{shortDate(newEndDate())}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`text-center ${inModal ? 'mb-3 sm:mb-6' : 'mb-10'}`}>
      <SoftIcon name="rocket" className={`inline-block ${inModal ? 'w-10 h-10 sm:w-12 sm:h-12' : 'w-16 h-16'} mb-2 sm:mb-3`} />
      <h2 className={`${titleSize} font-bold bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 bg-clip-text text-transparent mb-2`}>
        {t('common:promotions.promoteYourListing')}
      </h2>
      <p className={`text-neutral-600 ${inModal ? 'text-sm' : 'text-base md:text-lg'} max-w-2xl mx-auto`}>
        {t('common:promotions.description')}
      </p>
    </div>
  );
};

export default SelectorHeader;
