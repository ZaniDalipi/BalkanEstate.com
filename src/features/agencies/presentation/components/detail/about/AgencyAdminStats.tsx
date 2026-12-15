import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const Row: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="flex items-center justify-between text-sm">
    <span className="text-slate-500">{label}</span>
    {children}
  </div>
);

/** Figures only the agency's admins (and platform admins) see. */
const AgencyAdminStats: React.FC<{ agency: AgencyDetail }> = ({ agency }) => {
  const t = useAgencyT();
  const plan = agency.subscriptionPlan ?? 'free';
  return (
    <div className="bg-gradient-to-br from-slate-50 to-white rounded-xl p-5 border border-slate-200">
      <div className="flex items-center gap-2 mb-4">
        <SoftIcon name="chart" className="w-8 h-8 flex-shrink-0" />
        <h3 className="text-sm font-bold text-slate-900">{t('adminStats.title', 'Agency Stats')}</h3>
        <span className="ml-auto text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">{t('adminStats.adminOnly', 'Admin only')}</span>
      </div>
      <div className="space-y-2.5">
        <Row label={t('adminStats.profileViews', 'Profile Views')}>
          <span className="font-semibold text-slate-800">{agency.views ?? 0}</span>
        </Row>
        {(agency.yearsInBusiness ?? 0) > 0 && (
          <Row label={t('stats.yearsInBusiness', 'Years in Business')}>
            <span className="font-semibold text-slate-800">{agency.yearsInBusiness}</span>
          </Row>
        )}
        <Row label={t('adminStats.subscriptionPlan', 'Subscription Plan')}>
          <span className={`font-semibold px-2 py-0.5 rounded-full text-xs ${agency.subscriptionPlan === 'free' ? 'bg-slate-100 text-slate-600' : 'bg-amber-100 text-amber-700'}`}>
            {plan}
          </span>
        </Row>
        <Row label={t('adminStats.featuredStatus', 'Featured Status')}>
          {agency.isFeatured ? (
            <span className="font-semibold text-amber-600 flex items-center gap-1">
              <SoftIcon name="star" className="w-4 h-4 flex-shrink-0" />
              {t('adminStats.featured', 'Featured')}
            </span>
          ) : (
            <span className="text-slate-400 text-xs">{t('adminStats.notFeatured', 'Not featured')}</span>
          )}
        </Row>
        {agency.isFeatured && agency.featuredEndDate && (
          <Row label={t('adminStats.featuredUntil', 'Featured Until')}>
            <span className="font-semibold text-slate-800">{new Date(agency.featuredEndDate).toLocaleDateString()}</span>
          </Row>
        )}
        <Row label={t('adminStats.memberSince', 'Member Since')}>
          <span className="font-semibold text-slate-800">{agency.createdAt ? new Date(agency.createdAt).toLocaleDateString() : '—'}</span>
        </Row>
      </div>
    </div>
  );
};

export default AgencyAdminStats;
