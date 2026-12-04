import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { PendingAgencyData } from '../../../domain/agencyCheckout';

/** The agency about to be created: name, place and contact details. */
const PendingAgencyPreview: React.FC<{ agency: PendingAgencyData }> = ({ agency }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="rounded-xl p-5 mb-6 border border-amber-200" style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fff7ed 100%)' }}>
      <div className="flex items-center gap-3 mb-4">
        <SoftIcon name="building" className="w-12 h-12 flex-shrink-0" />
        <div>
          <h3 className="font-bold text-neutral-800 text-lg">{agency.name}</h3>
          <p className="text-sm text-neutral-600">{agency.city}, {agency.country}</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm">
        {agency.phone && (
          <div className="flex flex-col">
            <span className="text-neutral-500 text-xs uppercase tracking-wide">{t('agencies:ui.agencyPaymentPage.phone', 'Phone')}</span>
            <span className="text-neutral-700 font-medium">{agency.phone}</span>
          </div>
        )}
        {agency.email && (
          <div className="flex flex-col">
            <span className="text-neutral-500 text-xs uppercase tracking-wide">Email</span>
            <span className="text-neutral-700 font-medium">{agency.email}</span>
          </div>
        )}
        {agency.licenseNumber && (
          <div className="flex flex-col">
            <span className="text-neutral-500 text-xs uppercase tracking-wide">{t('agencies:ui.agencyPaymentPage.license', 'License')}</span>
            <span className="text-neutral-700 font-medium">{agency.licenseNumber}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default PendingAgencyPreview;
