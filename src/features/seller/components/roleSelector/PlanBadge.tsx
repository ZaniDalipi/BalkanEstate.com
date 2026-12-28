import React from 'react';
import { useTranslation } from 'react-i18next';

const PRO = 'bg-amber-500 text-white';
const AGENCY = 'bg-primary text-white';
const BADGES: Record<string, { key: string; label: string; look: string }> = {
  trial: { key: 'trial', label: 'Trial', look: 'bg-blue-100 text-blue-700' },
  enterprise: { key: 'enterprise', label: 'Enterprise', look: AGENCY },
  agency_owner: { key: 'agencyOwner', label: 'Agency Owner', look: AGENCY },
  agency_agent: { key: 'agencyAgent', label: 'Agency Agent', look: AGENCY },
  buyer: { key: 'buyer', label: 'Buyer', look: 'bg-green-500 text-white' },
  free: { key: 'free', label: 'Free', look: 'bg-gray-200 text-neutral-700' },
};

/** The plan somebody posts with. A plan we have no badge for is a paid one. */
const PlanBadge: React.FC<{ plan: string }> = ({ plan }) => {
  const { t } = useTranslation(['seller']);
  const { key, label, look } = BADGES[plan.toLowerCase()] ?? { key: 'pro', label: 'Pro', look: PRO };
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${look}`}>{t(`seller:roleSelector.badges.${key}`, label)}</span>;
};

export default PlanBadge;
