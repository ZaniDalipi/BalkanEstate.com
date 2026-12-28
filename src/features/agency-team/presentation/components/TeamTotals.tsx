import React from 'react';
import { useTranslation } from 'react-i18next';
import { ListingsLeft } from '@/src/features/my-plan';
import { addedByAgents, canMakeCodes, type Team } from '../../domain/team';
import NewCodes from './NewCodes';

const CARD = 'rounded-xl border border-neutral-200 bg-white p-4 sm:p-5';

/** What the agency has to share: seats and listings. */
const TeamTotals: React.FC<{ agencyId: string; team: Team }> = ({ agencyId, team }) => {
  const { t } = useTranslation(['myPlan']);
  const { seats, listings, members } = team;
  const added = addedByAgents(members);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section aria-labelledby="team-listings" className={CARD}>
        <h3 id="team-listings" className="mb-2 font-semibold text-neutral-900">{t('myPlan:team.listings', 'Listings of the agency')}</h3>
        <ListingsLeft side={{ of: 'agency', amount: listings }} />
        {listings.runs && added > 0 && <p className="mt-1 text-xs text-neutral-500">{t('myPlan:team.added', { defaultValue: 'From agents with Pro: {{number}}', number: added })}</p>}
      </section>
      <section aria-labelledby="team-seats" className={CARD}>
        <h3 id="team-seats" className="mb-2 font-semibold text-neutral-900">{t('myPlan:team.seats', 'Seats')}</h3>
        <p className="text-2xl font-bold tabular-nums text-neutral-900">{t('myPlan:team.seatsTaken', { defaultValue: '{{taken}} of {{total}} taken', taken: seats.taken, total: seats.total })}</p>
        <div aria-hidden="true" className="mt-2 flex gap-1.5">
          {Array.from({ length: seats.total }, (_, seat) => <span key={seat} className={`h-2 flex-1 rounded-full ${seat < seats.taken ? 'bg-primary' : 'bg-neutral-200'}`} />)}
        </div>
        <p className="mt-2 text-xs text-neutral-500">{t('myPlan:team.unusedCodes', { defaultValue: 'Codes nobody used yet: {{number}}', number: seats.unusedCodes })}</p>
        <p className="mt-1 text-xs text-neutral-500">{t('myPlan:team.seatsHint', 'For agents with a code and agents whose Pro ended. Agents with their own Pro need no seat.')}</p>
        {canMakeCodes(team) && <NewCodes agencyId={agencyId} free={seats.codesToMake} />}
      </section>
    </div>
  );
};

export default TeamTotals;
