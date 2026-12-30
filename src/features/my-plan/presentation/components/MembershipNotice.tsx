import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { Button } from '@/src/shared/components/ui/Button';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Membership, MyPlan } from '../../domain/plan';
import { useMembershipText } from '../hooks/useMembershipText';
import EnterCodeForm from './EnterCodeForm';

/** Somebody's place in their agency. Without a seat: the days left, and what they can do. */
const MembershipNotice: React.FC<{ membership: Membership; plan: MyPlan }> = ({ membership, plan }) => {
  const { t } = useTranslation(['myPlan']);
  const [entering, setEntering] = useState(false);
  const { kind, title, text } = useMembershipText(membership, plan);
  const urgent = kind === 'waiting' || kind === 'paused' || kind === 'pausedOwner';
  const needsPlan = kind === 'waiting' || kind === 'seat';

  return (
    <section aria-label={t('myPlan:membership.label', 'Your agency')} className={`rounded-xl border p-4 shadow-sm sm:p-5 ${urgent ? 'border-amber-300 bg-amber-50' : 'border-neutral-200 bg-white'}`}>
      <div className="flex items-start gap-3">
        <SoftIcon name={urgent ? 'warning' : 'building'} className="h-9 w-9 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold text-neutral-900">{title}</h3>
          <p className="mt-1 text-sm text-neutral-700">{text}</p>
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
