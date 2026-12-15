import React from 'react';
import AchievementsSection, { type Achievement } from '@/components/shared/AchievementsSection';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import AboutStatsRow from './AboutStatsRow';
import AgencyAdminStats from './AgencyAdminStats';
import AgencyContactCard from './AgencyContactCard';
import AgencyDescription from './AgencyDescription';
import AgencySocialLinks from './AgencySocialLinks';
import TagListCard from './TagListCard';

interface AgencyAboutSectionProps {
  agency: AgencyDetail;
  achievements: Achievement[];
  listingsCount: number;
  membersCount: number;
  showAdminStats: boolean;
  /** The coupons, codes and actions below the details. */
  children: React.ReactNode;
}

/** About the agency: description, awards, figures, contact and expertise. */
const AgencyAboutSection: React.FC<AgencyAboutSectionProps> = ({ agency, achievements, listingsCount, membersCount, showAdminStats, children }) => {
  const t = useAgencyT();
  return (
    <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 overflow-hidden mb-8 border border-slate-100">
      <div className="relative px-6 md:px-8 py-6 border-b border-slate-100" style={{ background: 'rgba(248, 250, 252, 0.8)', backdropFilter: 'blur(20px) saturate(180%)' }}>
        <div className="relative flex items-center gap-4">
          <SoftIcon name="building" className="w-14 h-14 flex-shrink-0" />
          <div>
            <h2 className="text-xl md:text-2xl font-bold text-slate-900 mb-1">{t('agencyDetails:about.title', { agencyName: agency.name })}</h2>
            {agency.yearsInBusiness && (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary/10 rounded-full text-primary text-xs font-medium">
                  <SoftIcon name="sparkles" className="w-4 h-4 flex-shrink-0" />
                  {t('agencyDetails:about.yearsOfExcellence', '{{years}}+ Years of Excellence', { years: agency.yearsInBusiness })}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="p-6 md:p-8">
        {agency.description && <AgencyDescription description={agency.description} />}
        {achievements.length > 0 && (
          <div className="mb-8">
            <AchievementsSection achievements={achievements} isOwner={false} entityType="agency" />
          </div>
        )}
        <AboutStatsRow agency={agency} listings={listingsCount} agents={membersCount} />

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-5">
            <AgencyContactCard agency={agency} />
            <AgencySocialLinks agency={agency} />
            <TagListCard icon="pin" title={t('agencyDetails:about.serviceAreas')} items={agency.serviceAreas} tone="emerald" />
            {showAdminStats && <AgencyAdminStats agency={agency} />}
          </div>
          <div className="space-y-5">
            <TagListCard icon="sparkles" title={t('agencyDetails:about.specialties')} items={agency.specialties} tone="primary" />
            <TagListCard icon="gradCap" title={t('agencyDetails:about.specializations')} items={agency.specializations} tone="violet" />
            <TagListCard icon="globe" title={t('agencyDetails:about.languagesSpoken')} items={agency.languages} tone="sky" />
          </div>
        </div>
        {children}
      </div>
    </div>
  );
};

export default AgencyAboutSection;
