/** Daily rental details, asked only of a luxury villa listed for rent. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { ClockTimeInput } from '@/src/shared/components/forms/ClockTimeInput';
import { inputBaseClasses, labelClasses, selectClasses } from '../form/listingFormStyles';
import { SelectChevron } from '../form/ListingFormControls';
import { LISTING_FIELDS_NS, type ListingFormFieldsProps } from './listingFieldsProps';

type Props = Pick<ListingFormFieldsProps, 'listingData' | 'setListingData' | 'handleInputChange' | 'fieldErrors'>;

const LuxuryDailyRentalFields: React.FC<Props> = ({ listingData, setListingData, handleInputChange, fieldErrors }) => {
    const { t } = useTranslation(LISTING_FIELDS_NS);
    return (
        <fieldset className="space-y-4 p-4 rounded-2xl border border-[#FFA500]/30 bg-[#FFA500]/5">
            <legend className="px-2 text-sm font-semibold text-[#0252CD] flex items-center gap-2">
                <SoftIcon name="landmark" className="w-5 h-5" />
                {t('seller:createListing.dailyRental.title', 'Daily Rental Details')}
            </legend>

            {/* Check-in / Check-out times */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label htmlFor="checkInTime" className={labelClasses}>
                        {t('seller:createListing.dailyRental.checkIn', 'Check-in Time')}
                    </label>
                    <ClockTimeInput
                        id="checkInTime"
                        error={fieldErrors.checkInTime}
                        value={listingData.checkInTime}
                        onChange={(v) => setListingData(p => ({ ...p, checkInTime: v }))}
                        className={inputBaseClasses}
                    />
                </div>
                <div>
                    <label htmlFor="checkOutTime" className={labelClasses}>
                        {t('seller:createListing.dailyRental.checkOut', 'Check-out Time')}
                    </label>
                    <ClockTimeInput
                        id="checkOutTime"
                        error={fieldErrors.checkOutTime}
                        value={listingData.checkOutTime}
                        onChange={(v) => setListingData(p => ({ ...p, checkOutTime: v }))}
                        className={inputBaseClasses}
                    />
                </div>
            </div>

            {/* Cleaning fee + cancellation policy */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label htmlFor="cleaningFee" className={labelClasses}>
                        {t('seller:createListing.dailyRental.cleaningFee', 'Cleaning Fee (€)')}
                    </label>
                    <input
                        type="number"
                        id="cleaningFee"
                        name="cleaningFee"
                        min={0}
                        value={listingData.cleaningFee || ''}
                        onChange={handleInputChange}
                        className={inputBaseClasses}
                        placeholder="0"
                    />
                </div>
                <div>
                    <label htmlFor="cancellationPolicy" className={labelClasses}>
                        {t('seller:createListing.dailyRental.cancellationPolicy', 'Cancellation Policy')}
                    </label>
                    <div className="relative">
                        <select
                            id="cancellationPolicy"
                            name="cancellationPolicy"
                            value={listingData.cancellationPolicy}
                            onChange={handleInputChange}
                            className={selectClasses}
                        >
                            <option value="">{t('seller:createListing.dailyRental.selectPolicy', 'Select…')}</option>
                            <option value="flexible">{t('seller:createListing.dailyRental.flexible', 'Flexible')}</option>
                            <option value="moderate">{t('seller:createListing.dailyRental.moderate', 'Moderate')}</option>
                            <option value="strict">{t('seller:createListing.dailyRental.strict', 'Strict')}</option>
                            <option value="non-refundable">{t('seller:createListing.dailyRental.nonRefundable', 'Non-refundable')}</option>
                        </select>
                        <SelectChevron />
                    </div>
                </div>
            </div>

            {/* Included services toggle row */}
            <div>
                <p className={labelClasses}>{t('seller:createListing.dailyRental.included', 'Included in Price')}</p>
                <div className="flex flex-wrap gap-3 mt-2">
                    {([
                        { field: 'breakfastIncluded' as const, icon: 'kitchen' as SoftIconName, label: t('seller:createListing.dailyRental.breakfast', 'Breakfast') },
                        { field: 'towelsIncluded'    as const, icon: 'bath' as SoftIconName,    label: t('seller:createListing.dailyRental.towels',    'Towels & Linen') },
                        { field: 'parkingIncluded'   as const, icon: 'car' as SoftIconName,     label: t('seller:createListing.dailyRental.parking',   'Parking') },
                    ]).map(({ field, icon, label }) => {
                        const active = !!listingData[field];
                        return (
                            <button
                                key={field}
                                type="button"
                                onClick={() => setListingData(p => ({ ...p, [field]: !p[field] }))}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                                    active
                                        ? 'bg-[#FFA500]/15 text-[#0252CD] border-[#FFA500]'
                                        : 'bg-white text-gray-500 border-gray-200 hover:border-[#FFA500]/60 hover:text-[#0252CD]'
                                }`}
                            >
                                <SoftIcon name={icon} className="w-5 h-5" />
                                {label}
                            </button>
                        );
                    })}
                </div>
            </div>
        </fieldset>
    );
};

export default LuxuryDailyRentalFields;
