import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import ViewingRequestsTab from '@/components/shared/ViewingRequestsTab';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import MyViewings from './MyViewings';

/** The account's viewings: the ones I asked for and, for people with listings, the ones asked of me. */
const ViewingsTab: React.FC<{ canReceive: boolean }> = ({ canReceive }) => {
  const { t } = useTranslation(['property']);
  const [params] = useSearchParams();
  if (!canReceive) return <MyViewings />;

  const sent = params.get('show') === 'sent';
  const sides = [
    { isOpen: !sent, path: paths.account('viewings'), label: t('property:viewings.mine.received', 'Received') },
    { isOpen: sent, path: paths.sentViewings(), label: t('property:viewings.mine.sent', 'Sent by me') },
  ];
  return (
    <div className="space-y-6">
      <div role="group" aria-label={t('property:viewings.title', 'Viewing Requests')} className="flex rounded-xl bg-neutral-100 p-1 sm:inline-flex">
        {sides.map(({ isOpen, path, label }) => (
          <button key={path} type="button" aria-pressed={isOpen} onClick={() => navigate(path, { replace: true, inPage: true })}
            className={`min-h-[44px] flex-1 whitespace-nowrap rounded-lg px-5 text-sm font-semibold transition-colors ${isOpen ? 'bg-white text-primary shadow-sm' : 'text-neutral-600 hover:text-neutral-900'}`}>
            {label}
          </button>
        ))}
      </div>
      {sent ? <MyViewings /> : <ViewingRequestsTab />}
    </div>
  );
};

export default ViewingsTab;
