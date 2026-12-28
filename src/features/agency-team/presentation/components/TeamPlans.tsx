import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/shared/components/ui/Button';
import { canReceiveCode, GIVE_CODE_ERRORS, inOrder } from '../../domain/team';
import { useGiveCode } from '../hooks/useGiveCode';
import { useTeam } from '../hooks/useTeam';
import TeamMemberRow from './TeamMemberRow';
import TeamTotals from './TeamTotals';

const PLACEHOLDER = 'block animate-shimmer rounded-xl bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 bg-[length:200%_100%] motion-reduce:animate-none';

/** For the people who run an agency: seats, shared listings, and every agent's plan. */
const TeamPlans: React.FC<{ agencyId: string }> = ({ agencyId }) => {
  const { t } = useTranslation(['myPlan', 'common']);
  const { team, isLoading, hasFailed, retry } = useTeam(agencyId);
  const { give, givingTo, error, given } = useGiveCode(agencyId);

  if (isLoading) {
    return (
      <div data-testid="team-plans-loading" aria-busy="true" className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2"><span className={`${PLACEHOLDER} h-36`} /><span className={`${PLACEHOLDER} h-36`} /></div>
        <span className={`${PLACEHOLDER} h-48`} />
      </div>
    );
  }
  if (hasFailed || !team) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-red-700">{t('myPlan:team.loadFailed', 'Seats and listings of the agency could not be loaded. Check your connection.')}</p>
        <Button variant="outline" onClick={retry} className="bg-white sm:min-h-[44px]">{t('common:tryAgain', 'Try Again')}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in motion-reduce:animate-none">
      <TeamTotals agencyId={agencyId} team={team} />
      <section aria-labelledby="team-plans" className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5">
        <h3 id="team-plans" className="font-semibold text-neutral-900">{t('myPlan:team.plans', 'Plans of the team')}</h3>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{t(`myPlan:team.errors.${error}`, GIVE_CODE_ERRORS[error])}</p>}
        {given && <p role="status" className="mt-2 text-sm text-emerald-700">{t('myPlan:team.given', { defaultValue: '{{name}} has an agent plan now.', name: given })}</p>}
        <ul className="divide-y divide-neutral-100">
          {inOrder(team.members).map((member) => (
            <TeamMemberRow key={member.userId} member={member} isGiving={givingTo === member.userId} isBusy={!!givingTo}
              onGiveCode={canReceiveCode(team, member) ? () => { void give(member); } : undefined} />
          ))}
        </ul>
      </section>
    </div>
  );
};

export default TeamPlans;
