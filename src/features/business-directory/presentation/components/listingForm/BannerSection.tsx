import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ListingImages } from '../../hooks/useListingImages';
import type { ListingFormVariant } from './listingFormVariant';
import { IMAGE_ACCEPT } from './LogoSection';
import { SECTION_CARD, SECTION_TITLE } from './formStyles';

/** The wide cover image at the top of the listing. */
const BannerSection: React.FC<{ banner: ListingImages['banner']; variant: ListingFormVariant }> = ({ banner, variant }) => {
  const { t } = useTranslation('businessDirectory');
  const hasImage = variant.imageControlsFor === 'file' ? !!banner.file : !!banner.preview;
  return (
    <Animated variant="fadeInUp" delay={40}>
      <div className={SECTION_CARD}>
        <h2 className={`${SECTION_TITLE} mb-4`}>{t('form.fields.banner', 'Cover Banner')}</h2>
        <div className="space-y-3">
          <div className="w-full h-32 rounded-xl bg-neutral-100 flex items-center justify-center overflow-hidden border-2 border-dashed border-neutral-300">
            {banner.preview ? (
              <img src={banner.preview} alt={t(`businessDirectory:ui.${variant.altKey}.bannerPreview`, 'Banner preview')} className="w-full h-full object-cover" />
            ) : (
              <div className="text-center">
                <SoftIcon name="photo" className="block w-12 h-12 mx-auto" />
                <p className="text-xs text-neutral-400 mt-1">{t('form.bannerHint', '1200 x 400px recommended')}</p>
              </div>
            )}
          </div>
          <div className="flex gap-2">
            <label className="px-4 py-2 bg-primary/10 text-primary rounded-xl text-sm font-medium cursor-pointer hover:bg-primary/20 transition-colors">
              {hasImage ? t('form.bannerChange', 'Change Banner') : t('form.bannerUpload', 'Upload Banner')}
              <input type="file" accept={IMAGE_ACCEPT} onChange={banner.pick} className="hidden" />
            </label>
            {hasImage && (
              <button
                type="button"
                onClick={banner.remove}
                className="px-4 py-2 text-red-500 hover:bg-red-50 rounded-xl text-sm font-medium transition-colors"
              >
                {t('form.bannerRemove', 'Remove')}
              </button>
            )}
          </div>
        </div>
      </div>
    </Animated>
  );
};

export default BannerSection;
