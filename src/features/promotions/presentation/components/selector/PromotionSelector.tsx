import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePromotionSelector } from '../../hooks/usePromotionSelector';
import type { PromotionSelectorProps } from '../../hooks/selector/selectorProps';
import { extensionTierStyles } from './tierStyles';
import SelectorHeader from './SelectorHeader';
import { BenefitsBanner, EndedPromotionNotice, PurchaseMessages } from './SelectorNotices';
import { AgencyAllowanceOption, CouponField, UrgentBadgeOption } from './SelectorOptions';
import UrgentFocusSection from './UrgentFocusSection';
import TierGrid from './TierGrid';
import PromotionDurationPicker from './PromotionDurationPicker';
import PromotionSummary from './PromotionSummary';
import SkipActions from './SkipActions';

/** Choose a tier, length, urgent badge and coupon, then buy, extend, or add the badge. */
const PromotionSelector: React.FC<PromotionSelectorProps> = (props) => {
  const { onSkip, onBack, inModal = false, isExtension = false, currentTier, currentEndDate, focusUrgent = false, hasUrgentBadge: alreadyHasUrgent = false, pendingPropertyData } = props;
  const s = usePromotionSelector(props);
  const { t } = useTranslation(['common']);
  const extStyle = extensionTierStyles[currentTier ?? 'featured'];

  if (s.loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!s.tiersData) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600" role="alert">{s.error || t('common:promotions.failedToLoad')}</p>
        <button onClick={onSkip} className="mt-4 px-6 py-2 bg-neutral-200 text-neutral-700 rounded-lg hover:bg-neutral-300">
          {t('common:promotions.skipForNow')}
        </button>
      </div>
    );
  }

  const tiersData = s.tiersData;
  const choosing = !isExtension && !focusUrgent;
  const ended = focusUrgent && s.isPromotionExpired;

  return (
    <div className={inModal ? 'w-full px-4 sm:px-6 pt-4 sm:pt-6 lg:pt-8 pb-4' : 'max-w-7xl mx-auto px-4 sm:px-6 py-8'}>
      <SelectorHeader
        inModal={inModal} isExtension={isExtension} focusUrgent={focusUrgent} alreadyHasUrgent={alreadyHasUrgent}
        currentTier={currentTier} currentEndDate={currentEndDate} newEndDate={s.newEndDate} extStyle={extStyle}
      />
      {ended && <EndedPromotionNotice onClose={onSkip} />}
      <PurchaseMessages successMessage={s.successMessage} error={s.isPromotionExpired ? null : s.error} />

      {/* An ended promotion gets no badge: the notice above sends the owner to extend it. */}
      {!ended && (
        <>
          <BenefitsBanner inModal={inModal} tone={isExtension ? `${extStyle.lightBg} border ${extStyle.border}` : 'bg-slate-50 border border-slate-200/60'} />

          {focusUrgent && (
            <UrgentFocusSection
              inModal={inModal} tiersData={tiersData} alreadyHasUrgent={alreadyHasUrgent}
              hasUrgentBadge={s.hasUrgentBadge} onUrgentChange={s.setHasUrgentBadge}
              wantsTierUpgrade={s.wantsTierUpgrade} onUpgradeChange={s.setWantsTierUpgrade}
              currentTier={currentTier} selectedTier={s.selectedTier} selectedDuration={s.selectedDuration} onSelectTier={s.setSelectedTier}
            />
          )}

          {choosing && (
            <div className={inModal ? 'mb-5' : 'mb-8'}>
              <h3 className={`${inModal ? 'text-base' : 'text-xl'} font-bold text-neutral-900 mb-4`}>{t('common:promotions.chooseYourPlan')}</h3>
              <TierGrid
                className={`grid grid-cols-1 sm:grid-cols-3 items-stretch ${inModal ? 'gap-3' : 'gap-5'}`}
                tiersData={tiersData} selectedTier={s.selectedTier} selectedDuration={s.selectedDuration} onSelect={s.setSelectedTier}
              />
            </div>
          )}

          {(s.selectedTier || !choosing) && (
            <>
              <PromotionDurationPicker
                selectedDuration={s.selectedDuration} onDurationChange={s.setSelectedDuration} pricing={tiersData.pricing}
                tierToUse={isExtension ? currentTier : s.selectedTier} isExtension={isExtension} extStyle={extStyle}
              />
              {choosing && <UrgentBadgeOption urgent={tiersData.urgentModifier} checked={s.hasUrgentBadge} onChange={s.setHasUrgentBadge} />}
              {choosing && s.agencyAllocation && s.canUseAgencyAllocation && (
                <AgencyAllowanceOption allocation={s.agencyAllocation} tier={s.selectedTier} checked={s.useAgencyAllocation} onChange={s.setUseAgencyAllocation} />
              )}
              {!s.useAgencyAllocation && (
                <CouponField code={s.couponCode} onChange={s.setCouponCode} validating={s.validatingCoupon} validation={s.couponValidation} />
              )}
              <PromotionSummary
                priceInfo={s.priceInfo} selectedDuration={s.selectedDuration} isExtension={isExtension} focusUrgent={focusUrgent}
                extStyle={extStyle} wantsTierUpgrade={s.wantsTierUpgrade} useAgencyAllocation={s.useAgencyAllocation}
                couponValidation={s.couponValidation} isProcessing={s.isProcessing} successMessage={s.successMessage}
                hasPendingProperty={!!pendingPropertyData} onBack={onBack} onSkip={onSkip} onPurchase={s.handlePurchase}
              />
            </>
          )}

          {!s.selectedTier && choosing && (
            <SkipActions onBack={onBack} onSkip={onSkip} disabled={s.isProcessing} pending={!!pendingPropertyData} />
          )}
        </>
      )}
    </div>
  );
};

export default PromotionSelector;
