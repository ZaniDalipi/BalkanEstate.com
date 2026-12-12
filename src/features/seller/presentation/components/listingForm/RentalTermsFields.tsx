/** A rental's period, deposit, stay limits, start date and occupants. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberInputWithSteppers from '@/components/shared/NumberInputWithSteppers';
import type { ListingData } from '../../../domain/listingForm';
import { inputBaseClasses, labelClasses, selectClasses } from '../form/listingFormStyles';
import { SelectChevron } from '../form/ListingFormControls';
import { fieldSetter, LISTING_NS, type SetListingData } from './listingFormState';

/** The stay limit's upper bound per rent period (max stay allows 120 months). */
const stayMax = (period: ListingData['rentPeriod'], monthly: number) =>
    period === 'daily' ? 365 : period === 'weekly' ? 52 : monthly;

const RentalTermsFields: React.FC<{ listingData: ListingData; setListingData: SetListingData; currencySymbol: string }> = ({
    listingData, setListingData, currencySymbol,
}) => {
    const { t } = useTranslation(LISTING_NS);
    const set = fieldSetter(setListingData);
    const period = listingData.rentPeriod;
    return (
        <>
            {/* Rent Period */}
            <div>
                <label className={`${labelClasses} !text-blue-500`}>{t('rental:form.rentPeriod')}</label>
                <div className="relative">
                    <select
                        name="rentPeriod"
                        value={period}
                        onChange={(e) => set('rentPeriod', e.target.value as ListingData['rentPeriod'])}
                        className={selectClasses}
                    >
                        <option value="monthly">{t('rental:form.rentPeriods.monthly')}</option>
                        <option value="weekly">{t('rental:form.rentPeriods.weekly')}</option>
                        <option value="daily">{t('rental:form.rentPeriods.daily')}</option>
                    </select>
                    <SelectChevron />
                </div>
            </div>

            {/* Security Deposit */}
            <div>
                <label htmlFor="securityDeposit" className={`${labelClasses} !text-blue-500`}>{t('rental:form.securityDeposit')}</label>
                <div className="relative">
                    <input
                        type="number"
                        id="securityDeposit"
                        value={listingData.securityDeposit > 0 ? listingData.securityDeposit : ''}
                        onChange={(e) => set('securityDeposit', Number(e.target.value) || 0)}
                        className={`${inputBaseClasses} pl-10`}
                        placeholder="0"
                        min={0}
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{currencySymbol}</span>
                </div>
            </div>

            {/* Min Stay — label adapts to rentPeriod */}
            <NumberInputWithSteppers
                label={
                    period === 'daily' ? t('rental:form.minLeaseDurationDays', 'Min Lease (days)')
                        : period === 'weekly' ? t('rental:form.minLeaseDurationWeeks', 'Min Lease (weeks)')
                            : t('rental:form.minLeaseDuration')
                }
                value={listingData.minimumLeaseDuration}
                min={1}
                max={stayMax(period, 60)}
                onChange={(val) => set('minimumLeaseDuration', val)}
            />

            {/* Max Stay — label adapts to rentPeriod */}
            <NumberInputWithSteppers
                label={
                    period === 'daily' ? t('rental:form.maxLeaseDurationDays', 'Max Lease (days)')
                        : period === 'weekly' ? t('rental:form.maxLeaseDurationWeeks', 'Max Lease (weeks)')
                            : t('rental:form.maxLeaseDuration')
                }
                value={listingData.maximumLeaseDuration}
                min={1}
                max={stayMax(period, 120)}
                onChange={(val) => set('maximumLeaseDuration', val)}
            />

            {/* Available From */}
            <div>
                <label htmlFor="availableFrom" className={`${labelClasses} !text-blue-500`}>{t('rental:form.availableFrom')}</label>
                <input
                    type="date"
                    id="availableFrom"
                    lang="en-GB"
                    value={listingData.availableFrom}
                    onChange={(e) => set('availableFrom', e.target.value)}
                    className={inputBaseClasses}
                    min={new Date().toISOString().split('T')[0]}
                />
            </div>

            {/* Max Occupants */}
            <NumberInputWithSteppers
                label={t('rental:form.maxOccupants')}
                value={listingData.maxOccupants}
                min={1}
                max={20}
                onChange={(val) => set('maxOccupants', val)}
            />
        </>
    );
};

export default RentalTermsFields;
