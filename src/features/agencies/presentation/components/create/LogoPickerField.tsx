import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { Upload, X } from 'lucide-react';
import { labelClasses } from './createFormStyles';
import type { CreateAgencyForm } from '../../hooks/create/useCreateAgencyForm';

/** The agency logo: preview, change or remove (JPEG, PNG, WebP or SVG, up to 5 MB). */
const LogoPickerField: React.FC<{ form: CreateAgencyForm }> = ({ form }) => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { logoFile, logoPreview, handleLogoChange, removeLogo } = form;
  return (
    <div>
      <label className={labelClasses}>
        {t('create.fields.logo', 'Agency Logo')}
      </label>
      <div className="flex items-center gap-4">
        {logoPreview ? (
          <div className="relative group">
            <img
              src={logoPreview}
              alt={t('create.fields.logoPreview', 'Logo preview')}
              className="w-20 h-20 rounded-xl object-cover border border-neutral-200 shadow-sm"
            />
            <button
              type="button"
              onClick={removeLogo}
              className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label={t('create.buttons.removeLogo', 'Remove logo')}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="w-20 h-20 rounded-xl border-2 border-dashed border-neutral-300 flex items-center justify-center bg-neutral-50">
            <SoftIcon name="photo" className="w-12 h-12" />
          </div>
        )}
        <div className="flex-1">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-neutral-300 rounded-xl text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer">
            <Upload className="w-4 h-4" />
            {logoFile ? t('create.buttons.changeLogo', 'Change Logo') : t('create.buttons.uploadLogo', 'Upload Logo')}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml,image/heic,image/heif"
              onChange={handleLogoChange}
              className="hidden"
            />
          </label>
          <p className="text-xs text-neutral-500 mt-2">
            {t('create.hints.logo', 'JPEG, PNG, WebP or SVG. Max 5MB.')}
          </p>
        </div>
      </div>
    </div>
  );
};

export default LogoPickerField;
