import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAgency } from '@/src/features/agencies/hooks';
import { useAppContext } from '@/context/AppContext';
import { managesAgency } from '@/src/features/agencies/utils/managesAgency';
import ProfileForm from './ProfileForm';
import { AchievementsSection } from '@/src/features/achievements';
import { SoftIcon } from '@/src/shared/illustrations';

interface AgencyProfileSectionProps {
  agencyId: string;
}

const AgencyProfileSection: React.FC<AgencyProfileSectionProps> = ({ agencyId }) => {
  const { t } = useTranslation(['agencyDashboard']);
  const { state } = useAppContext();
  const { agency, isLoading, error } = useAgency(agencyId);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse" />
        <div className="bg-white rounded-xl p-6 space-y-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-10 bg-gray-100 rounded animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !agency) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <SoftIcon name="warning" className="w-12 h-12 mx-auto mb-2" />
        <p className="text-red-700 font-medium">
          {t('agencyDashboard:profile.loadError', 'Failed to load agency profile.')}
        </p>
      </div>
    );
  }

  const canEdit = managesAgency(agency, state.currentUser);

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">
        {t('agencyDashboard:profile.title', 'Agency Profile')}
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <ProfileForm agency={agency} canEdit={canEdit} />
        </div>
        <div>
          <AchievementsSection owner={{ kind: 'agency', id: agencyId }} canEdit={canEdit} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6" />
        </div>
      </div>
    </div>
  );
};

export default AgencyProfileSection;
