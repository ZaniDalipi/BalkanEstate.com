import React, { useState } from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import type { LimitRequest } from '../../domain/limitRequest';
import { UNLIMITED } from '../../domain/usage';
import { useRequestTexts } from '../hooks/useRequestTexts';
import { DeclineDialog } from './DeclineDialog';
import { GrantDialog } from './GrantDialog';

/** Who asks for what, what they have now, and the two answers. */
const LimitRequestCard: React.FC<{ request: LimitRequest }> = ({ request }) => {
  const { t, day, nameOf } = useRequestTexts();
  const [answering, setAnswering] = useState<'grant' | 'decline' | null>(null);
  const { name, status, person, agency, now, wanted, message, askedAt, decidedAt, granted, reason } = request;
  const who = person?.name || person?.email || t('admin:limitRequests.gone', 'Account deleted');
  const close = () => setAnswering(null);
  const facts = [
    person && (person.plan ?? t('admin:limitRequests.noPlan', 'No paid plan')),
    now && (now.allowed === UNLIMITED ? t('admin:limitRequests.unlimited', 'Unlimited now') : t('admin:limitRequests.used', { defaultValue: '{{used}} of {{allowed}} used', used: now.used, allowed: now.allowed })),
    now?.renewsAt && t('admin:limitRequests.renews', { defaultValue: 'New ones on {{date}}', date: day(now.renewsAt) }),
    t('admin:limitRequests.askedOn', { defaultValue: 'Asked on {{date}}', date: day(askedAt) }),
  ].filter(Boolean);

  return (
    <li aria-label={`${who}: ${nameOf(name)}`} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <p className="break-words font-semibold text-gray-900">{who}{agency && <span className="font-normal text-gray-600"> · {agency}</span>}</p>
          {person && <p className="break-all text-sm text-gray-600">{person.email}</p>}
          <p className="mt-2 font-medium text-gray-900">
            {nameOf(name)}{wanted ? <span className="text-primary"> · {t('admin:limitRequests.wants', { defaultValue: 'wants {{amount}} more', amount: wanted })}</span> : null}
          </p>
          <p className="text-sm text-gray-600">{facts.join(' · ')}</p>
        </div>
        {status === 'open' && (
          <div className="flex w-full gap-2 whitespace-nowrap sm:w-auto">
            <Button variant="outline" className="flex-1 sm:min-h-[44px]" onClick={() => setAnswering('decline')}>{t('admin:limitRequests.decline', 'Decline')}</Button>
            <Button className="flex-1 sm:min-h-[44px]" disabled={!person} onClick={() => setAnswering('grant')}>{t('admin:limitRequests.give', 'Add more')}</Button>
          </div>
        )}
      </div>
      {message && <p className="mt-3 whitespace-pre-line break-words rounded-xl bg-gray-50 p-3 text-sm text-gray-800">{message}</p>}
      {status !== 'open' && decidedAt && (
        <p className={`mt-3 text-sm ${status === 'granted' ? 'text-emerald-700' : 'text-gray-600'}`}>
          {status === 'granted'
            ? t('admin:limitRequests.addedOn', { defaultValue: '{{amount}} added on {{date}}', amount: granted, date: day(decidedAt) })
            : t('admin:limitRequests.declinedOn', { defaultValue: 'Declined on {{date}}', date: day(decidedAt) })}{reason && `: ${reason}`}
        </p>
      )}
      {answering === 'grant' && <GrantDialog request={request} who={who} onClose={close} />}
      {answering === 'decline' && <DeclineDialog request={request} who={who} onClose={close} />}
    </li>
  );
};

export default LimitRequestCard;
