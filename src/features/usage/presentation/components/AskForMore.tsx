import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Shimmer from '@/src/features/my-plan/presentation/components/Shimmer';
import { usePlanDate } from '@/src/features/my-plan/presentation/hooks/usePlanDate';
import type { LimitName } from '../../domain/usage';
import { useLimitName } from '../hooks/useLimitName';
import { useAskForMore, useUsageLine } from '../hooks/useMyUsage';
import AskForMoreDialog from './AskForMoreDialog';

interface Props {
  name: LimitName;
  /** Sends at once, for inside a window that is already open. */
  atOnce?: boolean;
  className?: string;
}

/** "Request more" for one limit, or since when a request waits. Nothing for who cannot ask. */
const AskForMore: React.FC<Props> = ({ name, atOnce = false, className = '' }) => {
  const { t } = useTranslation(['usage']);
  const nameOf = useLimitName();
  const planDate = usePlanDate();
  const [isOpen, setIsOpen] = useState(false);
  const { line, isPending, isError } = useUsageLine(name);
  const { mutate, isPending: isSending, isError: hasFailed, data: sent } = useAskForMore();
  const askedAt = line?.askedAt ?? sent?.askedAt;

  if (isPending && !askedAt) return <Shimmer className={`h-11 w-36 ${className}`} />;
  // When it could not be read, the server decides
  if (!isError && !line?.mayAsk && !askedAt) return null;
  return (
    <div className={className}>
      {askedAt ? (
        <p role="status" className="text-sm text-emerald-700">{t('usage:asked', { defaultValue: 'You asked for more on {{date}}. Our team will write to you.', date: planDate(askedAt) })}</p>
      ) : (
        <button type="button" disabled={isSending} aria-busy={isSending} onClick={() => (atOnce ? mutate({ name }) : setIsOpen(true))}
          aria-label={t('usage:requestMoreOf', { defaultValue: 'Request more: {{name}}', name: nameOf(name) })}
          className="min-h-[44px] w-full rounded-lg border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:opacity-60">
          {isSending ? t('usage:ask.sending', 'Sending…') : t('usage:requestMore', 'Request more')}
        </button>
      )}
      {hasFailed && <p role="alert" className="mt-1.5 text-sm text-red-700">{t('usage:ask.failedTitle', 'The request was not sent')}. {t('usage:ask.failedText', 'Check your connection and try again.')}</p>}
      {/* Stays open after sending, to say that it was sent */}
      {isOpen && <AskForMoreDialog name={name} onClose={() => setIsOpen(false)} />}
    </div>
  );
};

export default AskForMore;
