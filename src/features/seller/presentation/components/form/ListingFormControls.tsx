/** Small controls used across the create-listing form. */
import React, { useState, useRef, useEffect, memo } from 'react';
import { useTranslation } from 'react-i18next';
import { inputBaseClasses } from './listingFormStyles';
import { Button } from '@/components/ui/liquid-glass-button';


/** Inline red message shown underneath an invalid field. */
export const FieldError: React.FC<{ message?: string; className?: string }> = ({ message, className = '' }) => {
    if (!message) return null;
    return (
        <p role="alert" className={`mt-1 flex items-center gap-1 text-xs font-medium text-red-600 ${className}`}>
            <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            {message}
        </p>
    );
};

/** Red asterisk marking a required field. */
export const RequiredMark: React.FC = () => (
    <span className="text-red-500 ml-0.5" aria-hidden="true">*</span>
);


// --- Helper Icons ---

export const CheckCircleIcon: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);

// --- Sub-components ---

export const ImageTagSelector: React.FC<{
    value: string;
    options: readonly string[];
    onChange: (tag: string) => void;
}> = memo(({ value, options, onChange }) => {
    const { t } = useTranslation(['seller', 'property']);
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const handleSelect = (tag: string) => {
        onChange(tag);
        setIsOpen(false);
    };

    useEffect(() => {
        const handleOutsideClick = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
        };
    }, []);

    // Labels shared with the property gallery filters (property:photos.categories)
    const getTagLabel = (tag: string) =>
        t(`property:photos.categories.${tag}`, { defaultValue: tag.replace(/_/g, ' ') });

    const selectedLabel = value ? getTagLabel(value) : t('seller:createListing.imageTags.selectTag', 'Select Tag');

    return (
        <div className="relative" ref={containerRef}>
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className="w-full glass-input px-3 py-2 text-sm font-semibold flex justify-between items-center"
            >
                {selectedLabel}
                <svg className={`w-4 h-4 ml-2 transition-transform text-gray-400 ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path></svg>
            </button>
            {isOpen && (
                <ul className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl max-h-64 overflow-y-auto shadow-xl py-1">
                    {options.map(tag => (
                        <li
                            key={tag}
                            onClick={() => handleSelect(tag)}
                            className={`px-3 py-2 text-sm cursor-pointer transition-colors ${tag === value ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-gray-700 hover:bg-gray-100'}`}
                        >
                            {getTagLabel(tag)}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
});


export const TagListInput: React.FC<{
    tags: string[];
    setTags: (tags: string[]) => void;
    label: string;
}> = memo(({ tags, setTags, label }) => {
    const { t } = useTranslation(['seller']);
    const [inputValue, setInputValue] = useState('');
    const inputId = `tag-input-${label.toLowerCase().replace(/\s+/g, '-')}`;

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const newTag = inputValue.trim();
            if (newTag && !tags.includes(newTag)) {
                setTags([...tags, newTag]);
            }
            setInputValue('');
        }
    };

    const removeTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    return (
        <div>
             <label htmlFor={inputId} className="block text-sm font-medium text-gray-500 mb-1">{label}</label>
            <div
                className={`${inputBaseClasses} flex flex-wrap items-center gap-2 h-auto py-1 cursor-text`}
                onClick={() => document.getElementById(inputId)?.focus()}
            >
                {tags.map(tag => (
                    <div key={tag} className="flex items-center gap-1 glass-badge text-sm font-semibold px-2.5 py-1 text-blue-600">
                        <span>{tag}</span>
                        <button type="button" onClick={(e) => { e.stopPropagation(); removeTag(tag); }} className="text-gray-400 hover:text-gray-600 transition-colors" aria-label={`Remove ${tag}`}>&times;</button>
                    </div>
                ))}
                <input
                    id={inputId}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={tags.length === 0 ? t('seller:createListing.fields.addTags') : ""}
                    className="flex-grow bg-transparent outline-none text-base h-8 text-gray-900 placeholder:text-gray-300"
                />
            </div>
        </div>
    );
});

// Tri-State Checkbox Component (No/Any/Yes)
export const TriStateCheckbox: React.FC<{
    label: string;
    value: boolean | undefined;
    onChange: (value: boolean | undefined) => void;
    /** Validation message - renders the control in red with the message underneath. */
    error?: string;
    /** Optional id on the wrapper, used to scroll the field into view on validation errors. */
    anchorId?: string;
}> = memo(({ label, value, onChange, error, anchorId }) => {
    const { t } = useTranslation(['seller']);
    const handleClick = () => {
        if (value === undefined) {
            onChange(true); // undefined -> Yes (true)
        } else if (value === true) {
            onChange(false); // Yes -> No (false)
        } else {
            onChange(undefined); // No -> Any (undefined)
        }
    };

    return (
        <div className="flex flex-col gap-2" id={anchorId}>
            <label className={`block text-sm font-medium ${error ? 'text-red-600' : 'text-gray-500'}`}>{label}</label>
            <div className={`flex gap-2 ${error ? 'rounded-lg ring-1 ring-red-500 p-1 -m-1' : ''}`}>
                <Button
                    type="button"
                    variant={value === false ? 'cool' : 'glass'}
                    size="sm"
                    onClick={() => onChange(false)}
                    className="text-xs font-medium rounded-lg"
                >
                    {t('seller:createListing.triState.no', 'No')}
                </Button>
                <Button
                    type="button"
                    variant={value === undefined ? 'cool' : 'glass'}
                    size="sm"
                    onClick={() => onChange(undefined)}
                    className="text-xs font-medium rounded-lg"
                >
                    {t('seller:createListing.triState.any', 'Any')}
                </Button>
                <Button
                    type="button"
                    variant={value === true ? 'cool' : 'glass'}
                    size="sm"
                    onClick={() => onChange(true)}
                    className="text-xs font-medium rounded-lg"
                >
                    {t('seller:createListing.triState.yes', 'Yes')}
                </Button>
            </div>
            <FieldError message={error} className="!mt-0" />
        </div>
    );
});

/** The chevron drawn over the right edge of a styled `<select>`. */
export const SelectChevron: React.FC = () => (
    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-gray-400">
        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
    </div>
);
