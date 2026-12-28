import React from 'react';
import { useTranslation } from 'react-i18next';
import { usePlanDate } from '@/src/features/my-plan';
import { Button } from '@/src/shared/components/ui/Button';
import type { TeamMember } from '../../domain/team';

const PLANS = {
  owner: { text: 'Owner', look: 'bg-primary/10 text-primary' },
  pro: { text: 'Own Pro', look: 'bg-emerald-50 text-emerald-700' },
  code: { text: 'Agency code', look: 'bg-violet-50 text-violet-700' },
  seat: { text: 'Seat, no plan', look: 'bg-amber-50 text-amber-700' },
  waiting: { text: 'No plan, no seat', look: 'bg-red-50 text-red-700' },
} as const;

interface TeamMemberRowProps { member: TeamMember; onGiveCode?: () => void; isGiving: boolean; isBusy: boolean }

/** One agent: what plan they have, until when, and what they posted and added. */
const TeamMemberRow: React.FC<TeamMemberRowProps> = ({ member: { name, standing, planEndsAt, daysLeft, adds, posted }, onGiveCode, isGiving, isBusy }) => {
  const { t } = useTranslation(['myPlan']);
  const planDate = usePlanDate();
  const { text, look } = PLANS[standing];
  return (
    <li className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium text-neutral-900">{name}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${look}`}>{t(`myPlan:team.plan.${standing}`, text)}</span>
        </p>
        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-neutral-500">
          <span>{t('myPlan:team.posted', { defaultValue: 'Posted for the agency: {{number}}', number: posted })}</span>
          {adds > 0 && <span>{t('myPlan:team.adds', { defaultValue: 'Adds: {{number}}', number: adds })}</span>}
          {planEndsAt && <span>{t('myPlan:team.until', { defaultValue: 'Plan until {{date}}', date: planDate(planEndsAt) })}</span>}
        </p>
        {standing === 'waiting' && daysLeft !== null && <p className="mt-1 text-xs font-medium text-red-700">{t('myPlan:team.leaves', { defaultValue: 'Leaves the agency without Pro or a code. Days left: {{number}}', number: daysLeft })}</p>}
      </div>
      {onGiveCode && (
        <Button variant="outline" size="sm" onClick={onGiveCode} isLoading={isGiving} disabled={isBusy} className="min-h-[44px] self-start sm:self-center">
          {t('myPlan:team.giveCode', 'Give code')}
        </Button>
      )}
    </li>
  );
};

export default TeamMemberRow;
