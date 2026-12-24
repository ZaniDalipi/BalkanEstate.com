import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/src/shared/types/models';

/** The agency window: specialties, certifications, featured status and business hours. */
const AgencyProfileExtras: React.FC<{ viewingAgency: Agency }> = ({ viewingAgency }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Specialties & Certifications */}
      {(viewingAgency.specialties && viewingAgency.specialties.length > 0) ||
       (viewingAgency.certifications && viewingAgency.certifications.length > 0) ? (
        <div className="border-t pt-4">
          <h5 className="font-semibold text-gray-900 mb-3">{t('admin:agencyManager.specialtiesAndCertifications')}</h5>
          <div className="grid grid-cols-2 gap-4">
            {viewingAgency.specialties && viewingAgency.specialties.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.specialties')}</label>
                <div className="flex flex-wrap gap-2">
                  {viewingAgency.specialties.map((specialty, idx) => (
                    <span key={idx} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                      {specialty}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {viewingAgency.certifications && viewingAgency.certifications.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">{t('admin:agencyManager.certifications')}</label>
                <div className="flex flex-wrap gap-2">
                  {viewingAgency.certifications.map((cert, idx) => (
                    <span key={idx} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                      {cert}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Featured Status */}
      {viewingAgency.isFeatured && (
        <div className="border-t pt-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
              {t('admin:agencyManager.featuredAgency')}
            </span>
            <span className="text-sm text-gray-500">{t('admin:agencyManager.featuredAgencyDesc')}</span>
          </div>
        </div>
      )}

      {/* Business Hours */}
      {viewingAgency.businessHours && Object.values(viewingAgency.businessHours).some(h => h) && (
        <div className="border-t pt-4">
          <h5 className="font-semibold text-gray-900 mb-3">{t('admin:agencyManager.businessHours')}</h5>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(viewingAgency.businessHours).map(([day, hours]) => (
              hours && (
                <div key={day} className="flex justify-between text-sm">
                  <span className="font-medium text-gray-700 capitalize">{day}:</span>
                  <span className="text-gray-600">{hours}</span>
                </div>
              )
            ))}
          </div>
        </div>
      )}
    </>
  );
};

export default AgencyProfileExtras;
