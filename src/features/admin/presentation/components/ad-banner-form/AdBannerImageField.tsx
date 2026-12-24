import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { PhotoIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AdBannerFormData } from '../../hooks/useAdBannerManager';
import { RECOMMENDED_DIMS, hintCls, labelCls } from './adBannerFormStyles';

/** The banner image: a preview at the slot's proportions, the upload button and a size note once it loads. */
const AdBannerImageField: React.FC<{
  formData: AdBannerFormData;
  isUploading: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
}> = ({ formData, isUploading, fileInputRef, onFileUpload }) => {
  const { t } = useTranslation(['admin']);
  const dims = RECOMMENDED_DIMS[formData.placement] || RECOMMENDED_DIMS['in-content'];
  const isTall = dims.h > dims.w;
  
  // Natural size of the uploaded image, read on load, to warn when it's too small.
  const [imgDims, setImgDims] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    setImgDims(null);
  }, [formData.imageUrl]);
  
  // Any shape fits now (blurred background fill), so only flag genuinely
  // low-resolution images that would look blurry.
  const tooSmall = imgDims !== null && Math.max(imgDims.w, imgDims.h) < 500;
  
  const previewBoxStyle: React.CSSProperties = isTall
    ? { height: 300, aspectRatio: `${dims.w} / ${dims.h}`, background: '#fff' }
    : { width: 300, maxWidth: '100%', aspectRatio: `${dims.w} / ${dims.h}`, background: '#fff' };
  
  return (
    <div>
      <label className={labelCls}>{t('admin:adBanners.image', 'Banner Image')} *</label>
      <div className="flex flex-col sm:flex-row items-start gap-4">
        {/* Preview at the exact slot proportions so you see the real fit */}
        <div
          className="relative rounded-lg overflow-hidden bg-gray-100 border border-gray-200 flex-shrink-0"
          style={previewBoxStyle}
        >
          {formData.imageUrl ? (
            <>
              {/* Blurred fill — mirrors how the live ad slot renders. */}
              <img
                src={optimizeImageUrl(formData.imageUrl, { width: 800 }) || formData.imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full"
                style={{ objectFit: 'cover', filter: 'blur(14px)', transform: 'scale(1.15)', opacity: 0.9 }}
              />
              <img
                src={optimizeImageUrl(formData.imageUrl, { width: 800 }) || formData.imageUrl}
                alt="preview"
                className="relative w-full h-full"
                style={{ objectFit: 'contain', display: 'block', zIndex: 1 }}
                onLoad={(e) =>
                  setImgDims({
                    w: e.currentTarget.naturalWidth,
                    h: e.currentTarget.naturalHeight,
                  })
                }
              />
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <SoftIcon name="photo" className="w-8 h-8" />
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={onFileUpload}
            className="hidden"
            id="ad-banner-file"
          />
          <label
            htmlFor="ad-banner-file"
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg cursor-pointer hover:bg-gray-200 transition-colors"
          >
            <PhotoIcon className="w-5 h-5" />
            {isUploading
              ? t('admin:adBanners.uploading', 'Uploading…')
              : formData.imageUrl
              ? t('admin:adBanners.replaceImage', 'Replace Image')
              : t('admin:adBanners.uploadImage', 'Upload Image')}
          </label>
          <p className="text-xs text-gray-500 mt-2">
            {t('admin:adBanners.bestFitSize', 'Best fit')}:{' '}
            <span className="font-medium text-gray-700">{dims.label}</span>
          </p>
          <p className={hintCls}>
            {t('admin:adBanners.imageHint3', 'Any image shape works — it\'s fitted automatically with a soft blurred background, so it never looks stretched or cropped. Use a large image (~1000px+) for a sharp result.')}
          </p>
          {imgDims && (
            <p className={`text-xs mt-1 ${tooSmall ? 'text-amber-600 font-medium' : 'text-green-600'}`}>
              {tooSmall && <SoftIcon name="warning" className="inline-block w-4 h-4 mr-1 align-[-3px]" />}
              {tooSmall
                ? t('admin:adBanners.imageLowRes', {
                    defaultValue: 'Image is only {{w}}×{{h}}px — it may look blurry. Use a larger image (~1000px or more).',
                    w: imgDims.w,
                    h: imgDims.h,
                  })
                : t('admin:adBanners.imageGood2', {
                    defaultValue: '✓ Image is {{w}}×{{h}}px — looks good.',
                    w: imgDims.w,
                    h: imgDims.h,
                  })}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdBannerImageField;
