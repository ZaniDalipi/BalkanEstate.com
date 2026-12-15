/** Lets a new listing go to the promotion step before it is published. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { LISTING_NS, type ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState, 'wantToPromote' | 'setWantToPromote'>;

const PromotionOptIn: React.FC<Props> = ({ wantToPromote, setWantToPromote }) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <div className="glass-fieldset border-gray-200">
            <div className="flex items-start gap-3 mb-4">
                <SoftIcon name="rocket" className="w-8 h-8 flex-shrink-0" />
                <div className="flex-1">
                    <h3 className="text-base font-bold text-gray-800 mb-1">
                        {t('seller:createListing.promotion.title')}
                    </h3>
                    <p className="text-sm text-gray-400">
                        {t('seller:createListing.promotion.description')}
                    </p>
                </div>
            </div>

            <label htmlFor="wantToPromote" className="flex items-start gap-3 cursor-pointer">
                <input
                    type="checkbox"
                    id="wantToPromote"
                    checked={wantToPromote}
                    onChange={(e) => setWantToPromote(e.target.checked)}
                    className="mt-0.5 w-5 h-5 rounded text-blue-500 focus:ring-blue-500/30 bg-gray-100/60 border-gray-300"
                />
                <div className="flex-1">
                    <span className="text-sm font-semibold text-gray-700">
                        {t('seller:createListing.promotion.checkbox')}
                    </span>
                    <p className="text-xs text-gray-400 mt-1">
                        {t('seller:createListing.promotion.hint')}
                    </p>
                </div>
            </label>

            {wantToPromote && (
                <div className="mt-4 p-4 glass-fieldset border-emerald-200">
                    <div className="flex items-start gap-2">
                        <span className="text-lg text-emerald-600">✓</span>
                        <div className="flex-1">
                            <p className="text-sm font-medium text-emerald-600 mb-1">
                                {t('seller:createListing.promotion.selected')}
                            </p>
                            <p className="text-xs text-emerald-500/70">
                                {t('seller:createListing.promotion.selectedHint')}
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PromotionOptIn;
