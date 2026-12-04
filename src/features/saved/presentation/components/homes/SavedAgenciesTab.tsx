import React from 'react';
import { useTranslation } from 'react-i18next';
import { BuildingOfficeIcon } from '@/constants';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { SavedAgency } from '../../../domain/savedAgency';
import CardSkeletons from './CardSkeletons';
import SavedAgencyCard from './SavedAgencyCard';
import SavedEmptyState from './SavedEmptyState';

/** The saved agencies, or a way to find some. */
const SavedAgenciesTab: React.FC<{ agencies: SavedAgency[]; isLoading: boolean }> = ({ agencies, isLoading }) => {
  const { t } = useTranslation('property');
  if (isLoading) return <CardSkeletons logoShape="rounded-xl" />;
  if (agencies.length === 0) {
    return (
      <SavedEmptyState
        icon={<BuildingOfficeIcon className="w-10 h-10 text-fuchsia-400" />}
        tint="from-fuchsia-100 to-purple-100"
        spheres={{ large: 'blue', small: 'purple' }}
        title={t('property:saved.agencies.noSaved', 'No Saved Agencies')}
        text={t('property:saved.agencies.clickHeart', 'Save agencies you like to find them quickly later.')}
        action={{
          label: t('property:saved.agencies.browseAgencies', 'Browse Agencies'),
          onClick: () => navigate(paths.agencies(), { direction: 'forward' }),
        }}
      />
    );
  }
  const open = (agency: SavedAgency) => navigate(paths.agencyOf(agency), { state: { agency }, direction: 'up' });
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {agencies.map(agency => <SavedAgencyCard key={agency.id || agency._id} agency={agency} onOpen={open} />)}
    </div>
  );
};

export default SavedAgenciesTab;
