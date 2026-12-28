import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { Button } from '@/src/shared/components/ui/Button';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Membership, MyPlan } from '../../domain/plan';
import { usePlanDate } from '../hooks/usePlanDate';
import EnterCodeForm from './EnterCodeForm';

type Kind = 'paused' | 'pausedOwner' | Membership['standing'];
const kindOf = ({ runs, standing }: Membership): Kind => {
  if (runs) return standing;
  return standing === 'owner' ? 'pausedOwner' : 'paused';
};

const TEXTS: Record<Kind, { title: string; text: string }> = {
  paused: { title: 'The plan of {{agency}} has ended', text: 'You are still in the agency, but nobody can post for it until it is renewed.' },
  pausedOwner: { title: 'The plan of {{agency}} has ended', text: 'Nobody can post for the agency until you renew. Your agents stay, and those with a code get their plan back when you do.' },
  waiting: { title: 'Get Pro to stay in {{agency}}', text: 'Your Pro has ended and all seats of the agency are taken. Without a plan your membership ends on {{date}}. Until then you can keep posting for the agency.' },
  seat: { title: 'You are in {{agency}} on one of its seats', text: 'You post from the listings of the agency. As a private seller you can have {{limit}} listings online.' },
  code: { title: 'Your agent plan comes from {{agency}}', text: 'It runs as long as you are in the agency and its plan runs.' },
  pro: { title: 'You are in {{agency}} with your own Pro', text: 'Your plan is yours: it does not change when you leave the agency.' },
  owner: { title: 'You run {{agency}}', text: 'Your agents and you share the listings of the agency.' },
};

/** Somebody's place in their agency. Without a seat: the days left, and what they can do. */
const MembershipNotice: React.FC<{ membership: Membership; plan: MyPlan }> = ({ membership, plan }) => {
  const { t } = useTranslation(['myPlan']);
  const planDate = usePlanDate();
  const [entering, setEntering] = useState(false);
  const kind = kindOf(membership);
  const values = { agency: membership.name, date: planDate(membership.leaveBy), limit: plan.listings.own.limit };
  const urgent = kind === 'waiting' || kind === 'paused' || kind === 'pausedOwner';
  const needsPlan = kind === 'waiting' || kind === 'seat';

  return (
    <section aria-label={t('myPlan:membership.label', 'Your agency')} className={`rounded-xl border p-4 shadow-sm sm:p-5 ${urgent ? 'border-amber-300 bg-amber-50' : 'border-neutral-200 bg-white'}`}>
      <div className="flex items-start gap-3">
        <SoftIcon name={urgent ? 'warning' : 'building'} className="h-9 w-9 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-neutral-900">{t(`myPlan:membership.${kind}.title`, { defaultValue: TEXTS[kind].title, ...values })}</h3>
          <p className="mt-1 text-sm text-neutral-700">{t(`myPlan:membership.${kind}.text`, { defaultValue: TEXTS[kind].text, ...values })}</p>
          {kind === 'waiting' && membership.daysLeft !== null && (
            <p className="mt-2 inline-block rounded-full bg-amber-200 px-3 py-1 text-sm font-bold text-amber-900">
              {t('myPlan:membership.daysLeft', { defaultValue: 'Days left: {{days}}', days: membership.daysLeft })}
            </p>
          )}
        </div>
      </div>
      {needsPlan && (
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Button onClick={() => navigate(paths.pricing())} className="sm:min-h-[44px]">{t('myPlan:actions.pro', 'Get Pro')}</Button>
          {!entering && <Button variant="outline" onClick={() => setEntering(true)} className="bg-white sm:min-h-[44px]">{t('myPlan:code.enter', 'Enter an agent code')}</Button>}
        </div>
      )}
      {kind === 'pausedOwner' && <Button onClick={() => navigate(paths.pricing())} className="mt-4 sm:min-h-[44px]">{t('myPlan:actions.renew', 'Renew now')}</Button>}
      {needsPlan && entering && <EnterCodeForm />}
    </section>
  );
};

export default MembershipNotice;
