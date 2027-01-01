import React from 'react';
import { Button } from '@/src/shared/components/ui/Button';
import type { FreeCode } from '../../domain/invoice';
import { useInvoiceTexts } from '../hooks/useInvoiceTexts';
import { CopyCode } from './CopyCode';
import { StatusBadge } from './StatusBadge';

const STATES = { ready: { colour: 'open', text: 'Not used yet' }, used: { colour: 'paid', text: 'Used' }, ended: { colour: 'cancelled', text: 'Ended' } } as const;

export const FreeCodeCard: React.FC<{ code: FreeCode; busy: boolean; onSend: () => void }> = ({ code: { code, to, planName, validUntil, sentAt, state }, busy, onSend }) => {
  const { t, day } = useInvoiceTexts();
  const facts = [
    planName,
    t('admin:invoices.code.until', { date: day(validUntil), defaultValue: 'Use by {{date}}' }),
    sentAt ? t('admin:invoices.card.sent', { date: day(sentAt), defaultValue: 'Last emailed {{date}}' }) : t('admin:invoices.card.notSent', 'Not emailed yet'),
  ];
  return (
    <li aria-label={code} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="min-w-0 flex-1 basis-56">
        <p className="flex flex-wrap items-center gap-2 font-semibold text-gray-900"><span className="break-words">{to?.name}</span><StatusBadge colour={STATES[state].colour}>{t(`admin:invoices.code.${state}`, STATES[state].text)}</StatusBadge></p>
        <p className="break-words text-sm text-gray-600">{to?.email}</p>
        <p className="break-words text-sm text-gray-600">{facts.join(' · ')}</p>
      </div>
      {state === 'ready' && (
        <div className="flex flex-wrap items-center gap-2">
          <CopyCode code={code} />
          <Button variant="outline" className="sm:min-h-[44px]" isLoading={busy} onClick={onSend}>{t('admin:invoices.code.send', 'Email code')}</Button>
        </div>
      )}
    </li>
  );
};
