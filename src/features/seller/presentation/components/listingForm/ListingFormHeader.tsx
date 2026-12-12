/** Top of the listing form: sale or rent, what kind of listing it is, photo tips, manual or AI. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { LiquidGlassControl } from '@/components/ui/liquid-glass-control';
import type { Mode } from '../../../domain/listingForm';
import { LISTING_NS, type ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState, 'listingData' | 'handleListingTypeChange' | 'mode' | 'setMode'>;

const ListingKindBanner: React.FC<{ isRental: boolean; isLuxuryVilla: boolean }> = ({ isRental, isLuxuryVilla }) => {
    const { t } = useTranslation(LISTING_NS);
    if (isLuxuryVilla) {
        return (
            <div className="flex items-center gap-3 p-3 mb-6 rounded-xl border border-secondary/40 bg-secondary/5">
                <SoftIcon name="landmark" className="w-9 h-9 flex-shrink-0" />
                <div>
                    <span className="text-sm font-bold text-primary-dark">{t('seller:createListing.luxuryVillaBanner.title', 'Luxury Villas Collection')}</span>
                    <p className="text-xs text-primary/70">{t('seller:createListing.luxuryVillaBanner.hint', 'This listing will appear in the exclusive Luxury Villas tab — visible to premium buyers searching for high-end Balkan retreats.')}</p>
                </div>
            </div>
        );
    }
    if (!isRental) return null;
    return (
        <div className="flex items-center gap-3 p-3 glass-fieldset border-blue-200 mb-6">
            <SoftIcon name="key" className="w-8 h-8 flex-shrink-0" />
            <div>
                <span className="text-sm font-semibold text-blue-600">{t('rental:form.rentalListing')}</span>
                <p className="text-xs text-blue-500/70">{t('rental:form.rentalListingHint')}</p>
            </div>
        </div>
    );
};

const ListingFormHeader: React.FC<Props> = ({ listingData, handleListingTypeChange, mode, setMode }) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <>
            {/* Listing Type Toggle: Sale / Rent */}
            <div className="flex justify-center mb-6">
                <LiquidGlassControl
                    options={[
                        {
                            value: 'sale',
                            label: t('seller:createListing.listingType.sale', 'For Sale'),
                            icon: <SoftIcon name="cash" className="w-5 h-5" />,
                        },
                        {
                            value: 'rent',
                            label: t('seller:createListing.listingType.rent', 'For Rent'),
                            icon: <SoftIcon name="key" className="w-5 h-5" />,
                        },
                    ]}
                    value={listingData.listingType}
                    onChange={handleListingTypeChange}
                />
            </div>

            <ListingKindBanner
                isRental={listingData.listingType === 'rent'}
                isLuxuryVilla={listingData.propertyType === 'luxury-villa'}
            />

            {/* Photo Tips */}
            <div className="glass-fieldset border-blue-200 text-blue-600 text-sm p-4 mb-6">
                <p><strong className="text-blue-600">{t('seller:createListing.photoTips.title')}:</strong> {t('seller:createListing.photoTips.description')}</p>
            </div>

            {/* Mode Toggle: AI / Manual */}
            <div className="flex justify-center mb-6">
                <LiquidGlassControl
                    options={[
                        {
                            value: 'manual',
                            label: t('seller:createListing.mode.manualEntry'),
                        },
                        {
                            value: 'ai',
                            label: t('seller:createListing.mode.aiCreator'),
                            icon: <SoftIcon name="sparkles" className="w-5 h-5" />,
                        },
                    ]}
                    value={mode}
                    onChange={(val) => setMode(val as Mode)}
                />
            </div>
        </>
    );
};

export default ListingFormHeader;
