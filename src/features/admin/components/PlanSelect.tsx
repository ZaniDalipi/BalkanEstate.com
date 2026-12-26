import React, { useId } from 'react';
import { useTranslation } from 'react-i18next';

/** The plans an admin can give a user, with the English name of each. */
const PLANS: ReadonlyArray<{ id: string; key: string; name: string }> = [
  { id: 'seller_pro_monthly', key: 'sellerProMonthly', name: 'Seller Pro Monthly' },
  { id: 'seller_pro_yearly', key: 'sellerProYearly', name: 'Seller Pro Yearly' },
  { id: 'seller_enterprise_yearly', key: 'sellerEnterpriseYearly', name: 'Seller Enterprise Yearly' },
  { id: 'buyer_monthly', key: 'buyerMonthly', name: 'Buyer Monthly' },
  { id: 'buyer_yearly', key: 'buyerYearly', name: 'Buyer Yearly' },
  { id: 'pro_monthly', key: 'proMonthly', name: 'Pro Monthly' },
  { id: 'pro_yearly', key: 'proYearly', name: 'Pro Yearly' },
  { id: 'agency_yearly', key: 'agencyYearly', name: 'Agency Yearly' },
  { id: 'agency_agent_yearly', key: 'agencyAgentYearly', name: 'Agency Pro (agency member)' },
];

interface PlanSelectProps {
  value: string;
  onChange: (plan: string) => void;
}

/** Picks a user's plan. A plan missing from the list is shown by its id, never as "no plan". */
export const PlanSelect: React.FC<PlanSelectProps> = ({ value, onChange }) => {
  const { t } = useTranslation('admin');
  const id = useId();
  const isUnlisted = value !== '' && !PLANS.some((plan) => plan.id === value);

  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-gray-600 mb-1">
        {t('admin:ui.userManagerDetail.plan', 'Plan')}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full min-h-[44px] px-3 py-2 border border-gray-300 rounded-lg text-sm"
      >
        <option value="">{t('admin:ui.userManagerDetail.selectPlan', '— Select Plan —')}</option>
        {PLANS.map((plan) => (
          <option key={plan.id} value={plan.id}>
            {t(`admin:ui.userManagerDetail.${plan.key}`, plan.name)}
          </option>
        ))}
        {isUnlisted && <option value={value}>{value}</option>}
      </select>
    </div>
  );
};
