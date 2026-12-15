/**
 * The form's field errors: every missing or invalid field is flagged at once,
 * the first one is scrolled to, and a flag drops as soon as its field is fixed.
 */
import { useCallback, useEffect, useState } from 'react';
import type { TFunction } from 'i18next';
import { type ListingData, type Step } from '../../../domain/listingForm';
import { fieldAnchorId, orderedErrorFields, validateListing, type FieldErrors } from '../../../domain/listingValidation';

interface Options {
    listingData: ListingData;
    imageCount: number;
    selectedCountry: string;
    selectedCity: string;
    setStep: (step: Step) => void;
    showError: (title: string, message: string) => void;
    t: TFunction;
}

/** Scrolls the first field in error into view and focuses it. */
export const focusFirstError = (errors: FieldErrors) => {
    const [firstField] = orderedErrorFields(errors);
    if (!firstField) return;
    // Wait for the fields to re-render in their error state before scrolling.
    window.requestAnimationFrame(() => {
        const anchor = document.getElementById(fieldAnchorId(firstField))
            || document.getElementById(firstField);
        if (!anchor) return;
        anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const focusable = anchor.matches('input, select, textarea')
            ? anchor
            : anchor.querySelector<HTMLElement>('input, select, textarea');
        focusable?.focus({ preventScroll: true });
    });
};

/** Keeps only the flagged fields that are still wrong; the same object when nothing changed. */
const stillWrong = (flagged: FieldErrors, current: FieldErrors): FieldErrors => {
    const fields = Object.keys(flagged);
    const next: FieldErrors = {};
    fields.forEach(field => {
        if (current[field]) next[field] = current[field];
    });
    const unchanged = Object.keys(next).length === fields.length
        && fields.every(field => next[field] === flagged[field]);
    return unchanged ? flagged : next;
};

export const useListingValidation = ({
    listingData, imageCount, selectedCountry, selectedCity, setStep, showError, t,
}: Options) => {
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

    const validateForm = useCallback((): FieldErrors => validateListing(
        { listingData, imageCount, selectedCountry, selectedCity },
        (key, fallback) => t(key, fallback ?? key),
    ), [selectedCountry, selectedCity, listingData, imageCount, t]);

    // Only fields already flagged are re-checked, so nothing turns red while typing.
    useEffect(() => {
        setFieldErrors(prev => (Object.keys(prev).length === 0 ? prev : stillWrong(prev, validateForm())));
    }, [validateForm]);

    /**
     * Runs validation, paints the offending fields red and surfaces a summary.
     * Returns true when the form is good to submit.
     */
    const runValidation = useCallback((): boolean => {
        const errors = validateForm();
        setFieldErrors(errors);
        if (Object.keys(errors).length === 0) return true;

        const messages = orderedErrorFields(errors).map(field => errors[field]);
        showError(t('validation:form.hasErrors', 'Please fix the errors before submitting'), messages.join(' • '));
        // Errors are only visible on the form itself.
        setStep('form');
        focusFirstError(errors);
        return false;
    }, [validateForm, showError, setStep, t]);

    return { fieldErrors, setFieldErrors, runValidation };
};
