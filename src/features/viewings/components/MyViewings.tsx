import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useMyViewings } from '../hooks/useMyViewings';
import MyViewingCard from './MyViewingCard';

const BUTTON = 'mt-4 min-h-[44px] rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark';

/** The visits I asked for and what came of them. */
const MyViewings: React.FC = () => {
  const { t } = useTranslation(['property', 'common']);
  const { data: viewings, isLoading, isError, refetch } = useMyViewings();
  const still = useReducedMotion();

  return (
    <section aria-label={t('property:viewings.mine.title', 'My viewings')} className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-neutral-800">{t('property:viewings.mine.title', 'My viewings')}</h2>
        <p className="mt-1 text-sm text-neutral-500">{t('property:viewings.mine.subtitle', 'The homes you asked to visit, and what the owner answered.')}</p>
      </div>

      {isLoading && (
        <div role="status" aria-label={t('common:loading', 'Loading')} className="space-y-4">
          {[1, 2, 3].map((n) => <div key={n} className="h-32 animate-shimmer rounded-2xl bg-neutral-100" />)}
        </div>
      )}

      {isError && (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p>{t('property:viewings.mine.loadFailed', 'Your viewings could not be loaded.')}</p>
          <button type="button" onClick={() => void refetch()} className="min-h-[44px] font-semibold underline">{t('common:tryAgain', 'Try again')}</button>
        </div>
      )}

      {viewings?.length === 0 && (
        <div className="py-12 text-center">
          <SoftIcon name="calendar" className="mx-auto mb-4 h-16 w-16" />
          <h3 className="text-lg font-semibold text-neutral-700">{t('property:viewings.mine.emptyTitle', 'You have not asked for a viewing yet')}</h3>
          <p className="mt-1 text-sm text-neutral-500">{t('property:viewings.mine.emptyText', 'Open a home you like and choose a day and time to visit it.')}</p>
          <button type="button" onClick={() => navigate(paths.search())} className={BUTTON}>{t('property:viewings.mine.browse', 'Browse homes')}</button>
        </div>
      )}

      {!!viewings?.length && (
        <motion.ul initial={still ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {viewings.map((viewing) => <MyViewingCard key={viewing.id} viewing={viewing} />)}
        </motion.ul>
      )}
    </section>
  );
};

export default MyViewings;
