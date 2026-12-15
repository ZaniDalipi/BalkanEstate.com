import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/types';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { AgencyBadge } from '@/src/features/agencies';

interface Props {
  agencies: Agency[];
  onOpenAgency: (agencyId: string) => void;
}

/** Up to 8 agencies as badges, and a link to all of them. */
const DirectoryAgencies: React.FC<Props> = ({ agencies, onOpenAgency }) => {
  const { t } = useTranslation(['agents']);
  if (agencies.length === 0) return null;
  return (
    <div className="mb-12 sm:mb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-2">{t('agents:agencies.title')}</h2>
          <p className="text-neutral-600 text-sm sm:text-base">{t('agents:agencies.subtitle')}</p>
        </div>
        <button
          onClick={() => navigate(paths.agencies())}
          className="text-primary font-semibold hover:underline text-sm sm:text-base"
        >
          {t('agents:agencies.viewAll')}
        </button>
      </div>
      <div className="flex flex-wrap gap-3 sm:gap-4">
        {agencies.slice(0, 8).map((agency) => (
          <AgencyBadge
            key={agency.id || agency._id}
            agencyName={agency.name}
            agencyLogo={agency.logo}
            type={agency.type || 'standard'}
            variant="minimal"
            size="md"
            showIcon={true}
            showText={true}
            clickable={true}
            asLink={false}
            onClick={() => onOpenAgency(agency.id || agency._id || '')}
            className="bg-white border border-neutral-200 hover:border-primary hover:shadow-md transition-all"
          />
        ))}
      </div>
    </div>
  );
};

export default DirectoryAgencies;
