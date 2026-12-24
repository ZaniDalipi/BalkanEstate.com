import React, { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyEditForm } from '../../hooks/useAgencyManager';

const MapLocationPicker = lazy(() => import('@/src/features/seller/MapLocationPicker.lazy'));

/** The agency edit form: the map pin and the social links. */
const AgencyEditLocationAndSocial: React.FC<{ editForm: AgencyEditForm; setEditForm: React.Dispatch<React.SetStateAction<AgencyEditForm>> }> = ({ editForm, setEditForm }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <>
      {/* Map Location Picker */}
      <div className="border-t pt-4">
        <Suspense fallback={
          <div className="w-full h-96 rounded-lg border-2 border-gray-200 flex items-center justify-center bg-gray-50">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        }>
          <MapLocationPicker
            lat={editForm.lat || 41.3275}
            lng={editForm.lng || 19.8187}
            address={editForm.address}
            zoom={editForm.lat ? 15 : 8}
            country={editForm.country}
            city={editForm.city}
            onLocationChange={(lat: number, lng: number) => setEditForm((prev) => ({ ...prev, lat, lng }))}
            onAddressChange={(address: string) => setEditForm((prev) => ({ ...prev, address }))}
          />
        </Suspense>
      </div>

      <div className="border-t pt-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">{t('admin:agencyManager.socialMediaLinks')}</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:agencyManager.facebookUrl')}
            </label>
            <input
              type="url"
              value={editForm.facebookUrl}
              onChange={(e) => setEditForm({ ...editForm, facebookUrl: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              placeholder="https://facebook.com/..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:agencyManager.instagramUrl')}
            </label>
            <input
              type="url"
              value={editForm.instagramUrl}
              onChange={(e) => setEditForm({ ...editForm, instagramUrl: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              placeholder="https://instagram.com/..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:agencyManager.linkedinUrl')}
            </label>
            <input
              type="url"
              value={editForm.linkedinUrl}
              onChange={(e) => setEditForm({ ...editForm, linkedinUrl: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              placeholder="https://linkedin.com/..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('admin:agencyManager.twitterUrl')}
            </label>
            <input
              type="url"
              value={editForm.twitterUrl}
              onChange={(e) => setEditForm({ ...editForm, twitterUrl: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg"
              placeholder="https://twitter.com/..."
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default AgencyEditLocationAndSocial;
