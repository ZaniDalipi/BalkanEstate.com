import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import Shimmer from '@/src/features/my-plan/presentation/components/Shimmer';
import { errorStatus } from '@/src/shared/api';
import { Button } from '@/src/shared/components/ui/Button';
import { SoftIcon } from '@/src/shared/illustrations';
import type { LimitName } from '../../domain/usage';
import { useMyUsage } from '../hooks/useMyUsage';
import UsageRow from './UsageRow';

/** Listings have a card of their own right above. */
const ELSEWHERE: readonly LimitName[] = ['listings', 'agency_listings'];

/** On the account page: what is used of every limit, with "Request more" next to each. */
const UsageSection: React.FC = () => {
  const { t } = useTranslation(['usage', 'common']);
  const { data, isPending, isFetching, error, refetch } = useMyUsage();
  const code = errorStatus(error);
  const lines = data?.filter(({ name }) => !ELSEWHERE.includes(name));
  return (
    <section aria-labelledby="my-usage" className="mb-6 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 id="my-usage" className="flex items-center gap-3 font-semibold text-neutral-900"><SoftIcon name="chart" className="h-9 w-9 flex-shrink-0" />{t('usage:title', 'What you have used')}</h3>
        {lines?.some(({ proHelps }) => proHelps) && <Button className="sm:min-h-[44px]" onClick={() => navigate(paths.pricing())}>{t('usage:getPro', 'Get Pro')}</Button>}
      </div>
      {isPending && (
        <div data-testid="usage-loading" aria-busy="true" className="space-y-6">{[0, 1, 2, 3].map((row) => <div key={row}><Shimmer className="h-4 w-40" /><Shimmer className="mt-2 h-2 w-full" /></div>)}</div>
      )}
      {!isPending && !lines && (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-700">
            {code
              ? t('usage:serverFailed', { code, defaultValue: 'What you have used could not be loaded, because of a problem on our side (error {{code}}). We keep trying.' })
              : t('usage:loadFailed', 'What you have used could not be loaded. Check your connection.')}
          </p>
          <Button variant="outline" isLoading={isFetching} onClick={() => void refetch()} className="bg-white sm:min-h-[44px]">{t('common:tryAgain', 'Try Again')}</Button>
        </div>
      )}
      {lines && <ul className="animate-fade-in divide-y divide-neutral-100 motion-reduce:animate-none">{lines.map((line) => <UsageRow key={line.name} line={line} />)}</ul>}
    </section>
  );
};

export default UsageSection;
