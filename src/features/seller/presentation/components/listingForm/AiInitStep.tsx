/** The AI's first step: language, type, place and photos, then Generate. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { Button } from '@/components/ui/liquid-glass-button';
import { PROPERTY_TYPE_OPTIONS } from '@/shared/constants/propertyTypes';
import { isPropertyType } from '@/shared/types/property.types';
import { LANGUAGES } from '../../../domain/listingForm';
import { labelClasses, selectClasses } from '../form/listingFormStyles';
import { SelectChevron } from '../form/ListingFormControls';
import AiLocationFields from './AiLocationFields';
import AiPhotoPicker from './AiPhotoPicker';
import { LISTING_NS, type ListingFormState } from './listingFormState';

const AiInitStep: React.FC<{ form: ListingFormState }> = ({ form }) => {
    const { t } = useTranslation(LISTING_NS);
    const { language, setLanguage, aiPropertyType, setAiPropertyType, images, handleGenerate } = form;
    return (
        <div className="animate-fade-in">
            <div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                    <div>
                        <label htmlFor="language" className={labelClasses}>{t('seller:createListing.language.label')}</label>
                        <div className="relative">
                            <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)} className={selectClasses}>
                                {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                            </select>
                            <SelectChevron />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="aiPropertyType" className={labelClasses}>{t('seller:form.propertyType')}</label>
                        <div className="relative">
                            <select
                                id="aiPropertyType"
                                value={aiPropertyType}
                                onChange={(e) => { if (isPropertyType(e.target.value)) setAiPropertyType(e.target.value); }}
                                className={selectClasses}
                            >
                                {PROPERTY_TYPE_OPTIONS.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {t(`seller:${option.labelKey}`, option.fallback)}
                                    </option>
                                ))}
                            </select>
                            <SelectChevron />
                        </div>
                    </div>
                </div>

                {/* Location Section for AI context */}
                <AiLocationFields {...form} />

                <AiPhotoPicker
                    images={images}
                    handleImageChange={form.handleImageChange}
                    removeImage={form.removeImage}
                    error={form.fieldErrors.images}
                />
                <Button type="button" variant="cool" size="xl" onClick={handleGenerate} className="w-full mt-6 text-lg font-bold rounded-xl" disabled={images.length === 0}><SoftIcon name="sparkles" className="w-7 h-7" />{t('seller:createListing.generate')}</Button>
            </div>
        </div>
    );
};

export default AiInitStep;
