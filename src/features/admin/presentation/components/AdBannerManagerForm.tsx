import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import type { AdBannerAdmin } from '@/src/features/promo';
import type { AdBannerFormData } from '../../domain/adBannerForm';
import type { SetAdField } from './ad-banner-form/adBannerFormStyles';
import AdBannerImageField from './ad-banner-form/AdBannerImageField';
import AdBannerDetailsFields from './ad-banner-form/AdBannerDetailsFields';
import AdBannerPlacementFields from './ad-banner-form/AdBannerPlacementFields';
import AdBannerPricingFields from './ad-banner-form/AdBannerPricingFields';
import AdBannerScheduleFields from './ad-banner-form/AdBannerScheduleFields';

interface Props {
  editingItem: AdBannerAdmin | null;
  formData: AdBannerFormData;
  setFormData: React.Dispatch<React.SetStateAction<AdBannerFormData>>;
  isUploading: boolean;
  isSaving: boolean;
  error: string | null;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

/** The admin's window to add or edit an ad banner. */
const AdBannerManagerForm: React.FC<Props> = ({
  editingItem,
  formData,
  setFormData,
  isUploading,
  isSaving,
  error,
  fileInputRef,
  onClose,
  onSubmit,
  onFileUpload,
}) => {
  const { t } = useTranslation(['admin']);
  const set: SetAdField = (key, value) => setFormData((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-md w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-2xl z-10">
          <h2 className="text-lg font-bold text-gray-900">
            {editingItem
              ? t('admin:adBanners.editBanner', 'Edit Ad Banner')
              : t('admin:adBanners.addBanner', 'Add Banner')}
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg">
            <XMarkIcon className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="p-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <AdBannerImageField formData={formData} isUploading={isUploading} fileInputRef={fileInputRef} onFileUpload={onFileUpload} />
          <AdBannerDetailsFields formData={formData} set={set} />
          <AdBannerPlacementFields formData={formData} set={set} />
          <AdBannerPricingFields formData={formData} set={set} />
          <AdBannerScheduleFields formData={formData} set={set} />

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {t('admin:adBanners.cancel', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {isSaving
                ? t('admin:adBanners.saving', 'Saving…')
                : editingItem
                ? t('admin:adBanners.saveChanges', 'Save Changes')
                : t('admin:adBanners.createBanner', 'Create Banner')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdBannerManagerForm;
