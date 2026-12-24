import { useCallback, useEffect, useState } from 'react';
import type { TFunction } from 'i18next';
import type { Property } from '@/src/shared/types/models';
import { requestViewing } from '../../../data/viewingApi';
import { bookedSlotKey, isValidEmail, type AvailabilityData, type Step } from '../../../domain/viewingSchedule';

const statusOf = (err: unknown) =>
    typeof err === 'object' && err !== null && 'statusCode' in err ? (err as { statusCode: unknown }).statusCode : undefined;

/**
 * The viewing request: the step, the picked date and time, the contact
 * details and their errors, and sending it. Everything resets when the modal
 * closes. A slot taken meanwhile (409) is marked booked and the visitor goes
 * back to pick another.
 */
export function useViewingForm(input: {
    property: Property;
    isOpen: boolean;
    t: TFunction;
    availability: AvailabilityData | null;
    setAvailability: React.Dispatch<React.SetStateAction<AvailabilityData | null>>;
}) {
    const { property, isOpen, t, availability, setAvailability } = input;
    const [step, setStep] = useState<Step>('datetime');
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [message, setMessage] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (isOpen) return;
        setStep('datetime'); setSelectedDate(''); setSelectedTime('');
        setName(''); setEmail(''); setPhone(''); setMessage('');
        setIsSubmitted(false); setIsSubmitting(false); setError(''); setFieldErrors({});
    }, [isOpen]);

    const validateDetails = useCallback(() => {
        const errors: Record<string, string> = {};
        if (!name.trim()) errors.name = t('rental:viewing.errors.nameRequired', 'Name is required');
        if (!email.trim()) errors.email = t('rental:viewing.errors.emailRequired', 'Email is required');
        else if (!isValidEmail(email)) errors.email = t('rental:viewing.errors.emailInvalid', 'Please enter a valid email');
        setFieldErrors(errors);
        return Object.keys(errors).length === 0;
    }, [name, email, t]);

    const handleSubmit = async () => {
        setError('');
        if (!selectedDate || !selectedTime) {
            setError(t('rental:viewing.errors.selectDateAndTime', 'Please select a date and time.'));
            return;
        }
        if (!name.trim() || !email.trim() || !isValidEmail(email.trim())) {
            setError(t('rental:viewing.errors.invalidDetails', 'Please provide valid contact details.'));
            return;
        }
        // The slot may have been booked since the list was loaded.
        const bookedKey = bookedSlotKey(selectedDate, selectedTime);
        if (availability?.bookedSlots?.includes(bookedKey)) {
            setError(t('rental:viewing.errors.slotAlreadyBooked', 'This time slot was just booked. Please select another.'));
            setSelectedTime('');
            return;
        }
        setIsSubmitting(true);
        try {
            await requestViewing({
                propertyId: property.id,
                date: selectedDate,
                timeSlot: selectedTime,
                visitorName: name.trim(),
                visitorEmail: email.trim(),
                visitorPhone: phone.trim() || undefined,
                visitorMessage: message.trim() || undefined,
            });
            setIsSubmitted(true);
        } catch (err: unknown) {
            if (statusOf(err) === 409) {
                setAvailability(prev => (prev ? { ...prev, bookedSlots: [...prev.bookedSlots, bookedKey] } : prev));
                setSelectedTime('');
                setStep('datetime');
            }
            const errMessage = err instanceof Error ? err.message : String(err);
            setError(errMessage || t('rental:viewing.errors.submitFailed', 'Failed to schedule viewing. Please try again.'));
        } finally {
            setIsSubmitting(false);
        }
    };

    return {
        step, setStep, selectedDate, setSelectedDate, selectedTime, setSelectedTime,
        name, setName, email, setEmail, phone, setPhone, message, setMessage,
        isSubmitted, isSubmitting, error, setError, fieldErrors, setFieldErrors,
        validateDetails, handleSubmit,
        canProceedToDetails: Boolean(selectedDate && selectedTime),
        canProceedToConfirm: Boolean(name.trim() && email.trim() && isValidEmail(email)),
        hasUnsavedChanges: Boolean(!isSubmitted && (selectedDate || selectedTime || name || email || phone || message)),
    };
}
