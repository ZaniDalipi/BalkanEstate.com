/** Links to a 360° tour and to a video of the property. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { inputBaseClasses, labelClasses } from '../form/listingFormStyles';
import VideoPlatformBadges from './VideoPlatformBadges';
import { LISTING_NS, type ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState, 'handleInputChange'> & { virtualTour360Url: string; tourUrl: string };

const MediaUrlFields: React.FC<Props> = ({ virtualTour360Url, tourUrl, handleInputChange }) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <>
            {/* 360 Virtual Tour URL */}
            <fieldset className="space-y-4 glass-fieldset border-purple-200">
                <div className="flex items-center gap-2 mb-2">
                    <SoftIcon name="tour360" className="w-7 h-7" />
                    <h3 className="text-base font-semibold text-purple-600">{t('seller:createListing.virtualTour.title')}</h3>
                </div>
                <p className="text-sm text-purple-500/70 mb-3">
                    {t('seller:createListing.virtualTour.description')}
                </p>
                <div>
                    <label htmlFor="virtualTour360Url" className={`${labelClasses} !text-purple-500`}>
                        {t('seller:createListing.virtualTour.label')}
                    </label>
                    <input
                        type="url"
                        id="virtualTour360Url"
                        name="virtualTour360Url"
                        value={virtualTour360Url}
                        onChange={handleInputChange}
                        placeholder={t('seller:createListing.virtualTour.placeholder')}
                        className={inputBaseClasses}
                    />
                </div>
                <p className="text-xs text-purple-600">
                    {t('seller:createListing.virtualTour.hint')}
                </p>
            </fieldset>

            {/* Property Video URL */}
            <fieldset className="space-y-4 glass-fieldset border-red-200">
                <div className="flex items-center gap-2 mb-2">
                    <SoftIcon name="video" className="w-7 h-7" />
                    <h3 className="text-base font-semibold text-red-600">{t('seller:createListing.video.title', 'Property Video')}</h3>
                </div>
                <p className="text-sm text-red-500/70 mb-3">
                    {t('seller:createListing.video.description', 'Add a video to showcase your property! Videos auto-play when visitors view your listing.')}
                </p>
                <div>
                    <label htmlFor="tourUrl" className={`${labelClasses} !text-red-500`}>
                        {t('seller:createListing.video.label', 'Video URL')}
                    </label>
                    <input
                        type="url"
                        id="tourUrl"
                        name="tourUrl"
                        value={tourUrl}
                        onChange={handleInputChange}
                        placeholder={t('seller:createListing.video.placeholder', 'https://youtube.com/watch?v=... or https://tiktok.com/...')}
                        className={inputBaseClasses}
                    />
                </div>
                <VideoPlatformBadges />
                <p className="text-xs text-red-600">
                    {t('seller:createListing.video.hint', 'Paste a link from YouTube, TikTok, Instagram, Facebook, or Vimeo. The video will auto-play when visitors view your listing!')}
                </p>
            </fieldset>
        </>
    );
};

export default MediaUrlFields;
