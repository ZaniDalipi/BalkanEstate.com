/** The rental section of the listing form (shown only for a rental). */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ListingData } from '../../../domain/listingForm';
import type { FieldErrors } from '../../../domain/listingValidation';
import RentalTermsFields from './RentalTermsFields';
import DailyStayFields from './DailyStayFields';
import RentalInclusions from './RentalInclusions';
import { LISTING_NS, type SetListingData } from './listingFormState';

const RentalFields: React.FC<{
    listingData: ListingData;
    setListingData: SetListingData;
    currencySymbol: string;
    fieldErrors: FieldErrors;
}> = ({ fieldErrors, ...props }) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <fieldset className="space-y-6 glass-fieldset border-blue-200">
            <div className="flex items-center gap-2 mb-2">
                <SoftIcon name="key" className="w-6 h-6" />
                <h3 className="text-base font-bold text-gray-700">{t('rental:form.rentalDetails')}</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <RentalTermsFields {...props} />
                {/* ── Daily-rental-only fields ── */}
                {props.listingData.rentPeriod === 'daily' && <DailyStayFields {...props} fieldErrors={fieldErrors} />}
            </div>

            <RentalInclusions listingData={props.listingData} setListingData={props.setListingData} />
        </fieldset>
    );
};

export default RentalFields;
