import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyAllocation, CouponValidationResult, UrgentModifier } from '@/src/shared/types';

/** The urgent badge tick box: large on its own screen, small as an add-on. */
export const UrgentBadgeOption: React.FC<{
  urgent: Pick<UrgentModifier, 'name' | 'description' | 'price'>;
  checked: boolean;
  onChange: (checked: boolean) => void;
  large?: boolean;
}> = ({ urgent, checked, onChange, large = false }) => {
  const { t } = useTranslation(['common']);
  const text = large ? 'text-base' : 'text-sm';
  return (
    <div className={large ? 'bg-red-50 rounded-xl border-2 border-red-200 p-5 mb-4 shadow-sm' : 'bg-red-50 rounded-xl border border-red-100 p-5 mb-4'}>
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 w-5 h-5 text-red-600 border-red-300 rounded focus:ring-red-500"
        />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className={`${text} ${large ? 'font-bold' : 'font-semibold'} text-gray-800`}>{urgent.name}</span>
            <span className="bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-full  inline-flex items-center gap-1">
              <SoftIcon name="flame" className="w-4 h-4" /> {t('common:promotions.urgent')}
            </span>
            <span className={`${text} font-bold text-red-600`}>{large ? '' : '+'}€{urgent.price}</span>
          </div>
          <p className={`${large ? 'text-sm' : 'text-xs'} text-gray-600`}>{urgent.description}</p>
        </div>
      </label>
    </div>
  );
};

/** Promote for free from the agency's monthly allowance. */
export const AgencyAllowanceOption: React.FC<{
  allocation: AgencyAllocation;
  tier: string | null;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ allocation, tier, checked, onChange }) => {
  const { t } = useTranslation(['common']);
  const { plan, remaining } = allocation;
  return (
    <div className="bg-neutral-50 rounded-lg border border-neutral-200 p-5 mb-4">
      <label className="flex items-start gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 w-4 h-4 text-neutral-800 border-neutral-300 rounded focus:ring-neutral-800"
        />
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-semibold text-neutral-800">{t('common:promotions.useAgencyAllocation')}</span>
            <span className="bg-green-600 text-white text-xs font-medium px-2 py-0.5 rounded">{t('common:promotions.free')}</span>
          </div>
          <p className="text-xs text-neutral-600 mb-2">
            {t('common:promotions.agencyAllocationDescription', { planName: plan.planName, tier })}
          </p>
          <div className="flex gap-3 text-xs text-neutral-700">
            <div>{t('common:promotions.featured')}: {remaining.featured}/{plan.monthlyFeaturedAds}</div>
            <div>{t('common:promotions.highlight')}: {remaining.highlight}/{plan.monthlyHighlightAds}</div>
            <div>{t('common:promotions.premium')}: {remaining.premium}/{plan.monthlyPremiumAds}</div>
          </div>
        </div>
      </label>
    </div>
  );
};

/** The coupon box and what the check said. */
export const CouponField: React.FC<{
  code: string;
  onChange: (code: string) => void;
  validating: boolean;
  validation: CouponValidationResult | null;
}> = ({ code, onChange, validating, validation }) => {
  const { t } = useTranslation(['common']);
  return (
    <div className="bg-white rounded-lg border border-neutral-200 p-5 mb-4">
      <h3 className="text-sm font-semibold text-neutral-800 mb-3">{t('common:promotions.couponCode')}</h3>
      <div className="flex gap-2">
        <input
          type="text"
          value={code}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder={t('common:promotions.enterCode')}
          aria-label={t('common:promotions.couponCode')}
          className="flex-1 px-3 py-2 text-sm border border-neutral-300 rounded focus:outline-none focus:ring-1 focus:ring-neutral-800 focus:border-neutral-800"
        />
        {validating && (
          <div className="flex items-center px-3 py-2 text-neutral-600">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-neutral-800"></div>
          </div>
        )}
      </div>
      {validation && (
        <div
          role={validation.isValid ? 'status' : 'alert'}
          className={`mt-2 p-2 rounded text-xs ${validation.isValid ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}`}
        >
          {validation.isValid ? (
            <span>{t('common:promotions.couponApplied', { amount: validation.discount.toFixed(2) })}</span>
          ) : (
            <span>{validation.message}</span>
          )}
        </div>
      )}
    </div>
  );
};
