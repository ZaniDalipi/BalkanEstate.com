import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { Upload, X } from 'lucide-react';
import { FieldError } from './DialogFieldParts';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';
import { DIALOG_LABEL as labelCls } from './dialogStyles';

/** The agency logo: preview, choose or change, remove. */
const DialogLogoField: React.FC<{ dialog: AgencyCreationDialog }> = ({ dialog }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { isCreating, fieldErrors, logoPreview, removeLogo, logoFile, handleLogoChange } = dialog;

  return (
    <div>
      <label className={labelCls}>{t('agents:agencyCreation.fields.logo', 'Agency Logo')}</label>
      <div className="flex items-center gap-4">
        {logoPreview ? (
          <div className="relative group">
            <img
              src={logoPreview}
              alt={t('agents:agencyCreation.fields.logoPreview', 'Logo preview')}
              className="w-16 h-16 rounded-xl object-cover border border-gray-200 shadow-sm"
            />
            <button
              type="button"
              onClick={removeLogo}
              disabled={isCreating}
              className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label={t('agents:agencyCreation.buttons.removeLogo', 'Remove logo')}
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="w-16 h-16 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center bg-gray-50">
            <SoftIcon name="photo" className="w-10 h-10" />
          </div>
        )}
        <div className="flex-1">
          <label
            className={`inline-flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer ${isCreating ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <Upload className="w-4 h-4" />
            {logoFile ? t('agents:agencyCreation.buttons.changeLogo', 'Change Logo') : t('agents:agencyCreation.buttons.uploadLogo', 'Upload Logo')}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              onChange={handleLogoChange}
              className="hidden"
              disabled={isCreating}
            />
          </label>
          <p className="text-xs text-gray-400 mt-1">{t('agents:agencyCreation.hints.logo', 'JPEG, PNG, WebP or SVG. Max 5MB.')}</p>
        </div>
      </div>
      <FieldError field="logo" fieldErrors={fieldErrors} />
    </div>

  );
};

export default DialogLogoField;
