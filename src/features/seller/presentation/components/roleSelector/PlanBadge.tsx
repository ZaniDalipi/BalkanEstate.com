/** The small label naming a role's plan. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { planBadgeKind, type PlanBadgeKind } from '../../../domain/roleAllowance';

const BADGE = 'text-xs font-semibold px-2 py-0.5 rounded';

const STYLES: Record<PlanBadgeKind, { tone: string; key: string; fallback?: string }> = {
    trial: { tone: 'bg-blue-100 text-blue-700', key: 'seller:roleSelector.badges.trial' },
    pro: { tone: 'bg-amber-500 text-white', key: 'seller:roleSelector.badges.pro' },
    enterprise: { tone: 'bg-primary text-white', key: 'seller:roleSelector.badges.enterprise', fallback: 'Enterprise' },
    agencyOwner: { tone: 'bg-primary text-white', key: 'seller:roleSelector.badges.agencyOwner' },
    agencyAgent: { tone: 'bg-primary text-white', key: 'seller:roleSelector.badges.agencyAgent' },
    buyer: { tone: 'bg-green-500 text-white', key: 'seller:roleSelector.badges.buyer' },
    free: { tone: 'bg-gray-200 text-neutral-700', key: 'seller:roleSelector.badges.free' },
    proRequired: { tone: 'bg-red-100 text-red-600', key: 'seller:roleSelector.badges.proRequired' },
};

const PlanBadge: React.FC<{ plan: string }> = ({ plan }) => {
    const { t } = useTranslation(['seller']);
    const { tone, key, fallback } = STYLES[planBadgeKind(plan)];
    return <span className={`${BADGE} ${tone}`}>{fallback ? t(key, fallback) : t(key)}</span>;
};

export default PlanBadge;
