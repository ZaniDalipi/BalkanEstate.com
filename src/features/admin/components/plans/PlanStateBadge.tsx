import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PlanState } from './planForm';

const LOOK: Record<PlanState, string> = {
  none: 'bg-gray-100 text-gray-600',
  active: 'bg-green-100 text-green-800',
  ended: 'bg-red-100 text-red-800',
  unfinished: 'bg-amber-100 text-amber-900',
};

/** Whether the user really has the plan now, not only its name. */
export const PlanStateBadge: React.FC<{ state: PlanState }> = ({ state }) => {
  const { t } = useTranslation('admin');
  const text: Record<PlanState, string> = {
    none: t('admin:ui.userManagerDetail.inactive', 'Inactive'),
    active: t('admin:ui.userManagerDetail.active2', 'Active'),
    ended: t('userPlan.ended', 'Ended'),
    unfinished: t('userPlan.unfinished', 'Not switched on'),
  };
  return <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${LOOK[state]}`}>{text[state]}</span>;
};
