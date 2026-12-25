import React from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import type { NewCodeForm } from '../../hooks/useDiscountCodeManager';

/** The plans a discount code can be limited to. */
const applicablePlanOptions = (t: TFunction) => [
  { value: 'listing_promotion_15days', label: t('admin:ui.discountCodeManagerForm.listingPromotion15Days', 'Listing Promotion (15 days)') },
  { value: 'seller_pro_monthly', label: t('admin:ui.discountCodeManagerForm.sellerProMonthly', 'Seller Pro (Monthly)') },
  { value: 'seller_pro_yearly', label: t('admin:ui.discountCodeManagerForm.sellerProYearly', 'Seller Pro (Yearly)') },
  { value: 'seller_enterprise_yearly', label: t('admin:ui.discountCodeManagerForm.enterprisePlan', 'Enterprise Plan') },
  { value: 'agent_pro_monthly', label: t('admin:ui.discountCodeManagerForm.agentProMonthly', 'Agent Pro (Monthly)') },
  { value: 'agent_pro_yearly', label: t('admin:ui.discountCodeManagerForm.agentProYearly', 'Agent Pro (Yearly)') },
  { value: 'buyer_monthly', label: t('admin:ui.discountCodeManagerForm.buyerPro', 'Buyer Pro') },
  { value: 'residence_pass_yearly', label: t('admin:ui.discountCodeManagerForm.residencePass', 'Project Pass (12 months)') },
  { value: 'residence_extra_building_yearly', label: t('admin:ui.discountCodeManagerForm.residenceExtraBuilding', 'Project extra buildings') },
];

/** The plans a code applies to (none ticked: all plans), with the project-codes hint. */
const ApplicablePlansField: React.FC<{
  newCode: NewCodeForm;
  setNewCode: React.Dispatch<React.SetStateAction<NewCodeForm>>;
}> = ({ newCode, setNewCode }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {t('admin:discountCodes.form.applicablePlans', 'Applicable Plans (optional)')}
      </label>
      <div className="space-y-2">
        {applicablePlanOptions(t).map((plan) => (
          <label key={plan.value} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={newCode.applicablePlans.includes(plan.value)}
              onChange={(e) => {
                if (e.target.checked) {
                  setNewCode({ ...newCode, applicablePlans: [...newCode.applicablePlans, plan.value] });
                } else {
                  setNewCode({ ...newCode, applicablePlans: newCode.applicablePlans.filter(p => p !== plan.value) });
                }
              }}
              className="rounded border-gray-300"
            />
            <span className="text-sm text-gray-700">{plan.label}</span>
          </label>
        ))}
      </div>
      <p className="text-xs text-gray-500 mt-1">{t('admin:discountCodes.form.leaveUncheckedAllPlans', 'Leave all unchecked to apply to all plans')}</p>
      <p className="text-xs text-gray-500 mt-1">{t('admin:discountCodes.form.residenceHint', 'Project unlock codes are easier to make in Developments & residences › Unlock codes (they must name a project product and cover its full price).')}</p>
    </div>
  );
};

export default ApplicablePlansField;
