import React, { useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { navigate } from '@/src/app/router/navigation';
import { ListState } from '@/src/features/invoices/presentation/components/ListState';
import { Button } from '@/src/shared/components/ui/Button';
import { REQUEST_STATUSES, type RequestStatus } from '../../domain/limitRequest';
import { useLimitRequests } from '../hooks/useLimitRequests';
import { useRequestTexts } from '../hooks/useRequestTexts';
import LimitRequestCard from './LimitRequestCard';

const NAMES: Record<RequestStatus, string> = { open: 'Waiting', granted: 'Added', declined: 'Declined' };

/** Admin › Requests for more. Which ones are shown is in the address (`?status=granted`). */
export const LimitRequestsAdmin: React.FC = () => {
  const { t } = useRequestTexts();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const status = REQUEST_STATUSES.find((one) => one === params.get('status')) ?? 'open';
  const [page, setPage] = useState(1);
  const { data, error, isFetching, isPlaceholderData, refetch } = useLimitRequests(status, page);
  const open = (next: RequestStatus) => { setPage(1); navigate(next === 'open' ? pathname : `${pathname}?status=${next}`, { inPage: true }); };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6">
      <h1 className="text-xl font-bold text-gray-900">{t('admin:sidebar.limitRequests', 'Requests for more')}</h1>
      <p className="mt-1 text-sm text-gray-600">{t('admin:limitRequests.intro', 'People who need more than their plan gives. What you add counts at once, and they are told.')}</p>
      <div role="group" aria-label={t('admin:limitRequests.filter', 'Show')} className="my-4 flex flex-wrap gap-2">
        {REQUEST_STATUSES.map((one) => (
          <button key={one} type="button" aria-pressed={status === one} onClick={() => open(one)}
            className={`min-h-[44px] rounded-full border px-4 text-sm font-medium ${status === one ? 'border-primary bg-primary text-white' : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'}`}>
            {t(`admin:limitRequests.status.${one}`, NAMES[one])}
          </button>
        ))}
      </div>
      {error && !data ? (
        <div role="alert" className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-800">{t('admin:limitRequests.loadFailed', 'The requests could not be loaded. Check your connection.')}</p>
          <Button variant="outline" isLoading={isFetching} onClick={() => void refetch()} className="bg-white sm:min-h-[44px]">{t('common:tryAgain', 'Try Again')}</Button>
        </div>
      ) : (
        <ListState data={isPlaceholderData && data?.page === page ? undefined : data} isFetching={isFetching} error={null} onRetry={() => void refetch()} onPage={setPage}
          empty={t(`admin:limitRequests.empty.${status === 'open' ? 'open' : 'done'}`, status === 'open' ? 'Nobody is waiting for an answer.' : 'Nothing here yet.')}>
          {(request) => <LimitRequestCard key={request.id} request={request} />}
        </ListState>
      )}
    </div>
  );
};
