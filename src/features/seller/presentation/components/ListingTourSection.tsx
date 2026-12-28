import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { FieldError, fieldAnchorId, inputBaseClasses, labelClasses } from '../../components/ListingFormHelpers';
import { ListingTourRooms } from './ListingTourRooms';

interface ListingTourSectionProps extends React.ComponentProps<typeof ListingTourRooms> {
  link: string;
  onLinkChange: React.ChangeEventHandler<HTMLInputElement>;
  error?: string;
}

/** "360° virtual tour" of a listing: a link to a tour elsewhere, 360° pictures of its own, or both. */
export const ListingTourSection: React.FC<ListingTourSectionProps> = ({ link, onLinkChange, error, tour, floors }) => {
  const { t } = useTranslation('seller');
  return (
    <fieldset id={fieldAnchorId('tourRooms')} className="glass-fieldset min-w-0 space-y-4 border-purple-200">
      <div className="mb-2 flex items-center gap-2">
        <SoftIcon name="tour360" className="h-7 w-7" />
        <h3 className="text-base font-semibold text-purple-600">{t('createListing.virtualTour.title', '360° Virtual Tour (Optional)')}</h3>
      </div>
      <ListingTourRooms tour={tour} floors={floors} />
      <FieldError message={error} />
      <div>
        <label htmlFor="virtualTour360Url" className={`${labelClasses} !text-purple-500`}>
          {t('createListing.virtualTour.label', '360° Tour URL')}
        </label>
        <input
          type="url"
          id="virtualTour360Url"
          name="virtualTour360Url"
          value={link}
          onChange={onLinkChange}
          placeholder={t('createListing.virtualTour.placeholder', 'https://my.matterport.com/show/?m=...')}
          className={inputBaseClasses}
        />
        <p className="mt-2 text-xs text-purple-600">{t('createListing.virtualTour.hint', 'Paste the embed or share URL from your 360 tour provider.')}</p>
      </div>
    </fieldset>
  );
};
