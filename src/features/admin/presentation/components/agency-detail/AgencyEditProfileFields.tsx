import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyEditForm } from '../../hooks/useAgencyManager';

/** The agency edit form: years, featured, specialties, certifications and business hours. */
const AgencyEditProfileFields: React.FC<{ editForm: AgencyEditForm; setEditForm: React.Dispatch<React.SetStateAction<AgencyEditForm>> }> = ({ editForm, setEditForm }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('admin:agencyManager.yearsInBusiness')}
          </label>
          <input
            type="number"
            min="0"
            value={editForm.yearsInBusiness}
            onChange={(e) => setEditForm({ ...editForm, yearsInBusiness: Number(e.target.value) })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          />
        </div>
        <div className="flex items-center pt-7">
          <input
            type="checkbox"
            id="isFeatured"
            checked={editForm.isFeatured}
            onChange={(e) => setEditForm({ ...editForm, isFeatured: e.target.checked })}
            className="w-4 h-4 text-blue-600 border-gray-300 rounded"
          />
          <label htmlFor="isFeatured" className="ml-2 text-sm text-gray-700">
            {t('admin:agencyManager.featuredAgency')}
          </label>
          {editForm.isFeatured && (
            <span className="ml-2 text-xs text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
              {t('admin:agencyManager.willAppearInFeatured')}
            </span>
          )}
        </div>
      </div>

      {/* Specialties */}
      <div className="border-t pt-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:agencyManager.specialtiesCommaSeparated')}
        </label>
        <input
          type="text"
          value={editForm.specialties.join(', ')}
          onChange={(e) => setEditForm({
            ...editForm,
            specialties: e.target.value.split(',').map(s => s.trim())
          })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          placeholder={t('admin:ui.agencyManagerDetail.residentialCommercialLuxuryProperties', 'Residential, Commercial, Luxury Properties')}
        />
      </div>

      {/* Certifications */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('admin:agencyManager.certificationsCommaSeparated')}
        </label>
        <input
          type="text"
          value={editForm.certifications.join(', ')}
          onChange={(e) => setEditForm({
            ...editForm,
            certifications: e.target.value.split(',').map(s => s.trim())
          })}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg"
          placeholder={t('admin:ui.agencyManagerDetail.licensedRealEstateAgencyIso', 'Licensed Real Estate Agency, ISO Certified')}
        />
      </div>

      {/* Business Hours */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">{t('admin:agencyManager.businessHours')}</h4>
        <div className="grid grid-cols-2 gap-4">
          {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => (
            <div key={day}>
              <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">
                {day}
              </label>
              <input
                type="text"
                value={editForm.businessHours[day as keyof typeof editForm.businessHours]}
                onChange={(e) => setEditForm({
                  ...editForm,
                  businessHours: { ...editForm.businessHours, [day]: e.target.value }
                })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                placeholder={t('admin:ui.agencyManagerDetail.n900Am600', '9:00 AM - 6:00 PM')}
              />
            </div>
          ))}
        </div>
      </div>
    </>
  );
};

export default AgencyEditProfileFields;
