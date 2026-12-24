import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { convertToUploadableImage, isHeicFile } from '@/shared/utils/imageConversion';
import { CloudArrowUpIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';

// ============================================================================
// Logo Upload Component
// ============================================================================

export interface LogoUploadProps {
  currentUrl: string;
  onUpload: (file: File) => void;
  onUrlChange: (url: string) => void;
  isUploading: boolean;
  label: string;
  previewBg?: 'light' | 'dark';
  maxSizeLabel?: string;
}

const LogoUpload: React.FC<LogoUploadProps> = ({
  currentUrl,
  onUpload,
  onUrlChange,
  isUploading,
  label,
  previewBg = 'light',
  maxSizeLabel = '5MB max, PNG/JPG/WebP',
}) => {
  const { t } = useTranslation(['admin']);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [currentUrl]);

  const handleFile = useCallback(async (selected: File) => {
    if (!selected.type.startsWith('image/') && !isHeicFile(selected)) return;
    // Convert HEIC/HEIF to JPEG before upload so the logo renders everywhere.
    const file = await convertToUploadableImage(selected);
    if (file.size > 5 * 1024 * 1024) return;
    onUpload(file);
  }, [onUpload]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const hasLogo = currentUrl && !imgError;

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-gray-700">{label}</label>

      {/* Upload Area */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => !isUploading && fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl transition-all cursor-pointer ${
          isDragging
            ? 'border-blue-500 bg-blue-50'
            : isUploading
              ? 'border-gray-300 bg-gray-50 cursor-wait'
              : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) handleFile(file);
            e.target.value = '';
          }}
          className="hidden"
        />

        {isUploading ? (
          <div className="flex flex-col items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-3" />
            <p className="text-sm text-gray-500">{t('admin:siteSettings.uploading')}</p>
          </div>
        ) : hasLogo ? (
          <div className="p-4">
            <div className={`flex items-center justify-center rounded-lg p-6 ${
              previewBg === 'dark' ? 'bg-gray-800' : 'bg-gray-50'
            }`}>
              <img
                src={currentUrl}
                alt={label}
                className="max-h-20 max-w-full object-contain"
                onError={() => setImgError(true)}
              />
            </div>
            <div className="flex items-center justify-center gap-2 mt-3 text-sm text-gray-500">
              <CloudArrowUpIcon className="w-4 h-4" />
              <span>{t('admin:siteSettings.clickOrDragToReplace')}</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 px-4">
            <SoftIcon name="photo" className="w-12 h-12 mb-3" />
            <p className="text-sm font-medium text-gray-700 mb-1">
              {t('admin:siteSettings.clickOrDragToUpload')}
            </p>
            <p className="text-xs text-gray-500">{maxSizeLabel}</p>
          </div>
        )}
      </div>

      {/* Toggle URL input */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowUrlInput(!showUrlInput)}
          className="text-xs text-blue-600 hover:text-blue-700 font-medium"
        >
          {showUrlInput ? t('admin:siteSettings.hideUrlInput') : t('admin:siteSettings.useUrlInstead')}
        </button>
      </div>

      {showUrlInput && (
        <input
          type="url"
          value={currentUrl || ''}
          onChange={e => onUrlChange(e.target.value)}
          placeholder="https://example.com/logo.png"
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
        />
      )}
    </div>
  );
};

export default LogoUpload;
