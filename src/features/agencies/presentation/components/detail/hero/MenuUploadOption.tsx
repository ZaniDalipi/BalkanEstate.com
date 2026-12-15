import React from 'react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

interface MenuUploadOptionProps {
  inputId: string;
  icon: SoftIconName;
  label: string;
  uploading: boolean;
  onFile: (file: File) => void | Promise<void>;
  className?: string;
}

/** A menu entry that picks an image (a spinner while it uploads). */
const MenuUploadOption: React.FC<MenuUploadOptionProps> = ({ inputId, icon, label, uploading, onFile, className = '' }) => {
  const t = useAgencyT();
  return (
    <>
      <input
        type="file"
        id={inputId}
        accept="image/*"
        onChange={async e => {
          const input = e.target;
          const file = input.files?.[0];
          if (!file) return;
          await onFile(file);
          // The same file can be picked again.
          input.value = '';
        }}
        disabled={uploading}
        className="hidden"
      />
      <label
        htmlFor={inputId}
        className={`w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer ${className} ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        {uploading ? (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-2 border-slate-300 border-t-primary"></div>
            {t('banner.uploading')}
          </>
        ) : (
          <>
            <SoftIcon name={icon} className="w-5 h-5 flex-shrink-0" />
            {label}
          </>
        )}
      </label>
    </>
  );
};

export default MenuUploadOption;
