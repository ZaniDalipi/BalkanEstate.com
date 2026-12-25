import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** No measurements yet: what they are and a link to the map. */
export const MeasurementsEmpty: React.FC = () => {
  const { t } = useTranslation(['common', 'account']);
  return (
    <div className="text-center py-12 bg-gray-50 rounded-xl">
      <SoftIcon name="ruler" className="w-12 h-12 mx-auto mb-3" />
      <h3 className="text-lg font-medium text-gray-700 mb-2">{t('common:measurements.emptyTitle')}</h3>
      <p className="text-gray-500 text-sm max-w-md mx-auto">
        {t('common:measurements.emptyDescription')}
      </p>
      <a
        href="/map"
        className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
      >
        <SoftIcon name="mapGrid" className="w-5 h-5" /> {t('common:measurements.openMap')}
      </a>
    </div>
  );
};
