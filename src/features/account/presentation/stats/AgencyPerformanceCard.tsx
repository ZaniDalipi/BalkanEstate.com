import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChartBarIcon } from '@/constants';

interface Props {
  agencyName: string;
  licenseVerified?: boolean;
  licenseNumber?: string;
}

/** The agent's agency, and their verified licence. */
const AgencyPerformanceCard: React.FC<Props> = ({ agencyName, licenseVerified, licenseNumber }) => {
  const { t } = useTranslation(['account']);
  return (
    <div className="mt-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
      <div className="flex items-center gap-3 mb-3">
        <div className="p-2 bg-blue-100 rounded-lg"><ChartBarIcon className="w-5 h-5 text-blue-600" /></div>
        <h3 className="text-lg font-semibold text-neutral-800">{t('account:statistics.agencyPerformance')}</h3>
      </div>
      <p className="text-neutral-600">{t('account:statistics.partOfAgency', { agency: agencyName })}</p>
      {licenseVerified && (
        <div className="mt-2 flex items-center gap-2">
          <span className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded-full font-medium">{t('account:statistics.verifiedLicense')}</span>
          <span className="text-sm text-neutral-500">{t('account:statistics.licenseNumber', { number: licenseNumber })}</span>
        </div>
      )}
    </div>
  );
};

export default AgencyPerformanceCard;
