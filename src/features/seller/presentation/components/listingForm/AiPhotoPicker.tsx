/** The photo drop box and the chosen photos, each with a delete button. */
import React from 'react';
import { useTranslation } from 'react-i18next';
import { XMarkIcon } from '@/src/shared/icons';
import { SoftIcon } from '@/src/shared/illustrations';
import { FieldError } from '../form/ListingFormControls';
import { LISTING_NS, type ListingFormState } from './listingFormState';

type Props = Pick<ListingFormState, 'images' | 'handleImageChange' | 'removeImage'> & { error?: string };

const AiPhotoPicker: React.FC<Props> = ({ images, handleImageChange, removeImage, error }) => {
    const { t } = useTranslation(LISTING_NS);
    return (
        <>
            <label htmlFor="image-upload" className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-xl cursor-pointer glass-fieldset transition-colors ${error ? 'border-red-500 bg-red-50/60 hover:bg-red-50' : 'border-gray-200 hover:bg-gray-50'}`}>
                <div className="flex flex-col items-center justify-center pt-5 pb-6"><SoftIcon name="camera" className="w-12 h-12 mb-3" /><p className="mb-2 text-sm text-gray-400"><span className={`font-semibold ${error ? 'text-red-600' : 'text-gray-600'}`}>{t('seller:createListing.upload.clickToUpload')}</span></p><p className="text-xs text-gray-300">{t('seller:createListing.upload.fileTypes')}</p></div>
                <input id="image-upload" type="file" multiple accept="image/*" className="hidden" onChange={handleImageChange} aria-invalid={!!error} aria-required="true" />
            </label>
            <FieldError message={error} />
            {images.length > 0 && (
                <div className="mt-4">
                    <p className="font-semibold text-sm mb-2 text-gray-600">{t('seller:createListing.upload.imagesSelected', { count: images.length })}</p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2">
                        {images.map((img, index) => {
                            const removeLabel = t('seller:createListing.imageManagement.removePhoto', 'Delete photo {{n}}', { n: index + 1 });
                            return (
                                <div key={img.previewUrl} className="relative group">
                                    <img src={img.previewUrl} alt={`preview ${index}`} className="w-full h-24 object-cover rounded-lg border border-gray-200" />
                                    {/* Always shown on touch screens (no hover there) */}
                                    <button type="button" onClick={() => removeImage(index)} aria-label={removeLabel} title={removeLabel} className="absolute top-1 right-1 z-10 w-7 h-7 flex items-center justify-center rounded-full bg-red-500/90 hover:bg-red-600 text-white shadow-md transition-opacity opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"><XMarkIcon className="w-4 h-4" /></button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </>
    );
};

export default AiPhotoPicker;
