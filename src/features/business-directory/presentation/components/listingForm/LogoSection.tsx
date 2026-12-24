import React from 'react';
import { useTranslation } from 'react-i18next';
import { Animated } from '@/src/shared/components/ui/Animations';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ListingImages } from '../../hooks/useListingImages';
import type { ListingFormVariant } from './listingFormVariant';
import { SECTION_CARD, SECTION_TITLE } from './formStyles';

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif';

interface LogoSectionProps {
  logo: ListingImages['logo'];
  isIndividual: boolean;
  variant: ListingFormVariant;
}

/** The logo (a business) or photo (an individual). */
const LogoSection: React.FC<LogoSectionProps> = ({ logo, isIndividual, variant }) => {
  const { t } = useTranslation('businessDirectory');
  const hasImage = variant.imageControlsFor === 'file' ? !!logo.file : !!logo.preview;
  return (
    <Animated variant="fadeInUp" delay={30}>
      <div className={SECTION_CARD}>
        <h2 className={`${SECTION_TITLE} mb-4`}>{isIndividual ? t('form.fields.avatar') : t('form.fields.logo')}</h2>
        <div className="flex items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-neutral-100 flex items-center justify-center flex-shrink-0 overflow-hidden border-2 border-dashed border-neutral-300">
            {logo.preview ? (
              <img src={logo.preview} alt={t(`businessDirectory:ui.${variant.altKey}.preview`, 'Preview')} className="w-full h-full object-cover rounded-xl" />
            ) : (
              <div className="text-center">
                <SoftIcon name="photo" className="block w-10 h-10 mx-auto" />
              </div>
            )}
          </div>
          <div className="flex-1">
            <div className="flex gap-2">
              <label className="px-4 py-2 bg-primary/10 text-primary rounded-xl text-sm font-medium cursor-pointer hover:bg-primary/20 transition-colors">
                {hasImage ? t('form.logoChange') : t('form.logoUpload')}
                <input type="file" accept={IMAGE_ACCEPT} onChange={logo.pick} className="hidden" />
              </label>
              {hasImage && (
                <button
                  type="button"
                  onClick={logo.remove}
                  className="px-4 py-2 text-red-500 hover:bg-red-50 rounded-xl text-sm font-medium transition-colors"
                >
                  {t('form.logoRemove')}
                </button>
              )}
            </div>
            <p className="text-xs text-neutral-400 mt-2">{t('form.logoHint')}</p>
          </div>
        </div>
      </div>
    </Animated>
  );
};

export default LogoSection;
