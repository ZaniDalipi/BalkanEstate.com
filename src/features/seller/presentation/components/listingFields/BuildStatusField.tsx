/** Ready or under construction, then the year built or the expected completion year. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberInputWithSteppers from '@/components/shared/NumberInputWithSteppers';
import {
    COMPLETION_YEAR_HORIZON,
    MIN_COMPLETION_YEAR,
    readCompletionYearInput,
} from '@/shared/property/construction';
import { fieldAnchorId } from '../../../domain/listingValidation';
import { inputBaseClasses, labelClasses, errorFieldClasses, errorLabelClasses } from '../form/listingFormStyles';
import { FieldError } from '../form/ListingFormControls';
import { LISTING_FIELDS_NS, type SectionProps } from './listingFieldsProps';

const BuildStatusField: React.FC<SectionProps> = ({ listingData, setListingData, fieldErrors }) => {
    const { t } = useTranslation(LISTING_FIELDS_NS);
    return (
        <div id={fieldAnchorId('expectedCompletionYear')} className="min-w-0">
            {/* Build status decides which year the seller is asked for:
                a finished building has a year built, one still going
                up has a completion year. Asking for both would invite
                a listing that claims to be built in a year it is also
                expected to be finished. */}
            <span className={`${labelClasses} ${fieldErrors.expectedCompletionYear ? errorLabelClasses : ''}`}>
                {t('seller:createListing.fields.buildStatus', 'Build status')}
            </span>
            <div className="flex gap-2 mb-3" role="group" aria-label={t('seller:createListing.fields.buildStatus', 'Build status')}>
                {([
                    { value: 'ready' as const, label: t('seller:createListing.fields.statusReady', 'Ready') },
                    { value: 'under-construction' as const, label: t('seller:createListing.fields.statusUnderConstruction', 'Under construction') },
                ]).map(({ value, label }) => {
                    const active = listingData.constructionStatus === value;
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setListingData(p => ({
                                ...p,
                                constructionStatus: value,
                                // Leaving a stale completion year behind would
                                // resurface if the seller toggled back and forth.
                                expected_completion_year: value === 'under-construction' ? p.expected_completion_year : 0,
                            }))}
                            className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium border transition-all ${
                                active
                                    ? 'bg-[#FFA500]/15 text-[#0252CD] border-[#FFA500]'
                                    : 'bg-white text-gray-500 border-gray-200 hover:border-[#FFA500]/60 hover:text-[#0252CD]'
                            }`}
                        >
                            {label}
                        </button>
                    );
                })}
            </div>

            {listingData.constructionStatus === 'under-construction' ? (
                <>
                    {/* Free entry, and optional: the handover year is the
                        seller's own estimate, so any year they choose to
                        give is accepted and leaving it blank publishes the
                        listing as "under construction" with no date. */}
                    <label htmlFor="expectedCompletionYear" className={`${labelClasses} ${fieldErrors.expectedCompletionYear ? errorLabelClasses : ''}`}>
                        {t('seller:createListing.fields.expectedCompletion', 'Expected completion')}
                        <span className="ml-1 font-normal text-gray-400">{t('seller:createListing.fields.optional', '(optional)')}</span>
                    </label>
                    <input
                        id="expectedCompletionYear"
                        type="number"
                        inputMode="numeric"
                        // A year, not a number: four digits at most, so a
                        // slipped keypress or a pasted "20353333" cannot
                        // become a value the form would only reject on
                        // submit. min/max state the same bounds for the
                        // browser's own stepper and validity UI.
                        min={MIN_COMPLETION_YEAR}
                        max={new Date().getFullYear() + COMPLETION_YEAR_HORIZON}
                        value={listingData.expected_completion_year || ''}
                        onChange={(e) => setListingData(p => ({
                            ...p,
                            expected_completion_year: readCompletionYearInput(e.target.value),
                        }))}
                        placeholder={t('seller:createListing.fields.completionYearPlaceholder', 'e.g. 2028')}
                        className={`${inputBaseClasses} ${fieldErrors.expectedCompletionYear ? errorFieldClasses : ''}`}
                        aria-invalid={!!fieldErrors.expectedCompletionYear}
                    />
                    <FieldError message={fieldErrors.expectedCompletionYear} />
                </>
            ) : (
                <NumberInputWithSteppers label={t('seller:createListing.fields.yearBuilt')} value={listingData.year_built} max={new Date().getFullYear()} onChange={(val) => setListingData(p => ({ ...p, year_built: val }))} />
            )}
        </div>
    );
};

export default BuildStatusField;
