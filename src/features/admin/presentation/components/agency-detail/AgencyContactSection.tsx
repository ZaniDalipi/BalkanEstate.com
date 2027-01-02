import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/src/shared/types/models';
import { externalHref } from '@/src/shared/utils/externalUrl';

/** The agency window: contact details and location. */
const AgencyContactSection: React.FC<{ viewingAgency: Agency }> = ({ viewingAgency }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Contact Information */}
      <div className="border-t pt-4">
        <h5 className="font-semibold text-gray-900 mb-3">{t('admin:agencyManager.contactInformation')}</h5>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.email')}</label>
            <div className="text-gray-900">{viewingAgency.email || '-'}</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.phone')}</label>
            <div className="text-gray-900">{viewingAgency.phone || '-'}</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.website')}</label>
            <div className="text-gray-900">
              {viewingAgency.website ? (
                <a href={externalHref(viewingAgency.website)} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                  {viewingAgency.website}
                </a>
              ) : '-'}
            </div>
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="border-t pt-4">
        <h5 className="font-semibold text-gray-900 mb-3">{t('admin:agencyManager.location')}</h5>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.address')}</label>
            <div className="text-gray-900">{viewingAgency.address || '-'}</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.city')}</label>
            <div className="text-gray-900">{viewingAgency.city || '-'}</div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.country')}</label>
            <div className="text-gray-900">{viewingAgency.country || '-'}</div>
          </div>
        </div>
      </div>
    </>
  );
};

export default AgencyContactSection;
