/** The asking price, or "by negotiation" instead of one. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { getCurrencySymbol } from '@/src/shared/utils/currency';
import { SoftIcon } from '@/src/shared/illustrations';
import { fieldAnchorId } from '../../../domain/listingValidation';
import { inputBaseClasses, labelClasses, errorFieldClasses, errorLabelClasses } from '../form/listingFormStyles';
import { FieldError, RequiredMark } from '../form/ListingFormControls';
import { LISTING_FIELDS_NS, type ListingFormFieldsProps } from './listingFieldsProps';

type Props = Pick<ListingFormFieldsProps, 'listingData' | 'setListingData' | 'fieldErrors' | 'handlePriceChange' | 'selectedCountry'>;

const PriceField: React.FC<Props> = ({ listingData, setListingData, fieldErrors, handlePriceChange, selectedCountry }) => {
    const { t } = useTranslation(LISTING_FIELDS_NS);
    return (
        <div className="md:col-span-2" id={fieldAnchorId('price')}>
            <label htmlFor="price" className={`${labelClasses} ${fieldErrors.price ? errorLabelClasses : ''}`}>
                {t('seller:createListing.fields.price')}<RequiredMark />
            </label>
            {!listingData.isNegotiable && (
                <div className="relative">
                    <input type="text" id="price" inputMode="numeric" name="price" value={listingData.price > 0 ? new Intl.NumberFormat('de-DE').format(listingData.price) : ''} onChange={handlePriceChange} className={`${inputBaseClasses} pl-10 ${fieldErrors.price ? errorFieldClasses : ''}`} placeholder="0" required aria-invalid={!!fieldErrors.price} />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">{getCurrencySymbol(selectedCountry)}</span>
                </div>
            )}
            <FieldError message={fieldErrors.price} />
            {listingData.isNegotiable && (
                <div className="flex items-center gap-2 h-12 px-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 font-medium text-sm">
                    <SoftIcon name="chat" className="w-5 h-5 flex-shrink-0" />
                    {t('seller:createListing.fields.priceByNegotiation', 'Price will be shown as "By Negotiation"')}
                </div>
            )}
            <label className="flex items-center gap-2 mt-2 cursor-pointer select-none group">
                <input
                    type="checkbox"
                    checked={listingData.isNegotiable}
                    onChange={(e) => {
                        const checked = e.target.checked;
                        setListingData(prev => ({
                            ...prev,
                            isNegotiable: checked,
                            ...(checked ? { price: 0 } : {}),
                        }));
                    }}
                    className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary/20 transition-colors"
                />
                <span className="text-sm text-gray-600 group-hover:text-gray-800 transition-colors">
                    {t('seller:form.negotiable', 'By Negotiation')}
                </span>
            </label>
        </div>
    );
};

export default PriceField;
