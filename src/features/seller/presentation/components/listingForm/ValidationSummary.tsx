/** Every field still missing, in form order, above the submit buttons. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { FIELD_ERROR_ORDER, type FieldErrors } from '../../../domain/listingValidation';
import { LISTING_NS } from './listingFormState';

const ValidationSummary: React.FC<{ fieldErrors: FieldErrors }> = ({ fieldErrors }) => {
    const { t } = useTranslation(LISTING_NS);
    const errorSummary = FIELD_ERROR_ORDER
        .filter(field => fieldErrors[field])
        .map(field => ({ field, message: fieldErrors[field] }));
    if (errorSummary.length === 0) return null;
    return (
        <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-red-700">
                <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
                {t('newListing:validation.fixHighlighted', 'Please complete the fields highlighted in red:')}
            </p>
            <ul className="mt-2 ml-7 list-disc space-y-1 text-sm text-red-600">
                {errorSummary.map(({ field, message }) => (
                    <li key={field}>{message}</li>
                ))}
            </ul>
        </div>
    );
};

export default ValidationSummary;
