/** Fields only a daily rental has: check-in and -out, cleaning fee, cancellation policy. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ClockTimeInput } from '@/src/shared/components/forms/ClockTimeInput';
import type { ListingData } from '../../../domain/listingForm';
import type { FieldErrors } from '../../../domain/listingValidation';
import { inputBaseClasses, labelClasses, selectClasses } from '../form/listingFormStyles';
import { SelectChevron } from '../form/ListingFormControls';
import { fieldSetter, LISTING_NS, type SetListingData } from './listingFormState';

const DailyStayFields: React.FC<{
    listingData: ListingData;
    setListingData: SetListingData;
    currencySymbol: string;
    fieldErrors: FieldErrors;
}> = ({ listingData, setListingData, currencySymbol, fieldErrors }) => {
    const { t } = useTranslation(LISTING_NS);
    const set = fieldSetter(setListingData);
    return (
        <>
            {/* Check-in Time */}
            <div>
                <label htmlFor="checkInTime" className={`${labelClasses} !text-blue-500`}>{t('rental:form.checkInTime', 'Check-in Time')}</label>
                <ClockTimeInput
                    id="checkInTime"
                    error={fieldErrors.checkInTime}
                    value={listingData.checkInTime}
                    onChange={(v) => set('checkInTime', v)}
                    className={inputBaseClasses}
                />
            </div>

            {/* Check-out Time */}
            <div>
                <label htmlFor="checkOutTime" className={`${labelClasses} !text-blue-500`}>{t('rental:form.checkOutTime', 'Check-out Time')}</label>
                <ClockTimeInput
                    id="checkOutTime"
                    error={fieldErrors.checkOutTime}
                    value={listingData.checkOutTime}
                    onChange={(v) => set('checkOutTime', v)}
                    className={inputBaseClasses}
                />
            </div>

            {/* Cleaning Fee */}
            <div>
                <label htmlFor="cleaningFee" className={`${labelClasses} !text-blue-500`}>{t('rental:form.cleaningFee', 'Cleaning Fee')}</label>
                <div className="relative">
                    <input
                        type="number"
                        id="cleaningFee"
                        value={listingData.cleaningFee > 0 ? listingData.cleaningFee : ''}
                        onChange={(e) => set('cleaningFee', Number(e.target.value) || 0)}
                        className={`${inputBaseClasses} pl-10`}
                        placeholder="0"
                        min={0}
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{currencySymbol}</span>
                </div>
            </div>

            {/* Cancellation Policy */}
            <div>
                <label htmlFor="cancellationPolicy" className={`${labelClasses} !text-blue-500`}>{t('rental:form.cancellationPolicy', 'Cancellation Policy')}</label>
                <div className="relative">
                    <select
                        id="cancellationPolicy"
                        value={listingData.cancellationPolicy}
                        onChange={(e) => set('cancellationPolicy', e.target.value as ListingData['cancellationPolicy'])}
                        className={selectClasses}
                    >
                        <option value="">{t('rental:form.cancellationPolicies.select', 'Select a policy')}</option>
                        <option value="flexible">{t('rental:form.cancellationPolicies.flexible', 'Flexible — Full refund 24h before check-in')}</option>
                        <option value="moderate">{t('rental:form.cancellationPolicies.moderate', 'Moderate — Full refund 5 days before check-in')}</option>
                        <option value="strict">{t('rental:form.cancellationPolicies.strict', 'Strict — 50% refund up to 1 week before')}</option>
                        <option value="non-refundable">{t('rental:form.cancellationPolicies.nonRefundable', 'Non-refundable')}</option>
                    </select>
                    <SelectChevron />
                </div>
            </div>
        </>
    );
};

export default DailyStayFields;
