import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { validateFullPhone } from '@/src/shared/components/ui/PhoneInput';
import { usePublicProducts } from '@/src/shared/query/hooks/useProducts';
import { canCreateAgency } from '@/src/shared/utils/subscriptionHelpers';
import { canSkipAgencyPayment } from '../../../domain/agencyCheckout';
import { DIALOG_STEP_COUNT, dialogHasInput, dialogStepErrors, type DialogStepError } from '../../../domain/agencyDialogForm';
import { isAgentUser } from '../../../domain/agencyManagement';
import { enterprisePlanFrom } from '../../../domain/enterprisePlan';
import { useLogoFile } from '../create/useLogoFile';
import { useDialogCreate } from './useDialogCreate';
import { useDialogFields } from './useDialogFields';

const STEP_ERRORS: Record<DialogStepError, string> = {
  nameRequired: 'Agency name is required',
  countryRequired: 'Country is required',
  cityRequired: 'City is required',
  emailRequired: 'Email address is required',
  emailInvalid: 'Please enter a valid email address',
  websiteInvalid: 'Website must start with http:// or https://',
};

/** The create-agency dialog: 5 steps, each checked before the next, then create or pay. */
export const useAgencyCreationDialog = (isOpen: boolean, onClose: () => void, onAgencyCreated: (agencyId: string) => void) => {
  const { t } = useTranslation(['agents', 'common']);
  const { state } = useAppContext();
  const user = state.currentUser;
  const [step, setStep] = useState(1);
  const [showCloseConfirmation, setShowCloseConfirmation] = useState(false);
  const fields = useDialogFields(isOpen);
  const { formData, setFieldErrors } = fields;
  const logo = useLogoFile({
    invalidType: t('agents:agencyCreation.validation.logoInvalidType', 'Please upload a JPEG, PNG, WebP, or SVG image'),
    tooLarge: t('agents:agencyCreation.validation.logoTooLarge', 'Logo must be under 5MB'),
  }, message => setFieldErrors(prev => ({ ...prev, logo: message })));
  const creation = useDialogCreate(formData, logo.logoFile, onClose, onAgencyCreated);
  const { setGlobalError } = creation;
  // The Enterprise plan's price and period, read when the dialog opens.
  const { data: sellerProducts } = usePublicProducts('seller', { enabled: isOpen });
  const enterprisePlan = useMemo(() => enterprisePlanFrom(sellerProducts), [sellerProducts]);

  const agencyEligibility = canCreateAgency(user?.subscription, user?.availableRoles, {
    role: user?.role, agentId: user?.agentId, licenseNumber: user?.licenseNumber,
  });
  const isUserAgent = !!user && isAgentUser(user);
  const canSkipPayment = canSkipAgencyPayment(user);

  // The page behind does not scroll while the dialog is open.
  useEffect(() => {
    if (!isOpen) return;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  // Each opening starts at the first step, without old errors.
  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setFieldErrors({});
    setGlobalError('');
  }, [isOpen, setFieldErrors, setGlobalError]);

  const stepErrors = (s: number): Record<string, string> => {
    const errors: Record<string, string> = {};
    for (const [field, error] of Object.entries(dialogStepErrors(s, formData))) {
      errors[field] = t(`agents:agencyCreation.validation.${error}`, STEP_ERRORS[error]);
    }
    if (s === 3) {
      const phoneError = validateFullPhone(formData.phone, true, (key, fallback) => t(key, fallback));
      if (phoneError) errors.phone = phoneError;
    }
    return errors;
  };

  const handleNext = () => {
    const errors = stepErrors(step);
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) setStep(s => Math.min(s + 1, DIALOG_STEP_COUNT));
  };
  const handleBack = () => {
    setFieldErrors({});
    setStep(s => Math.max(s - 1, 1));
  };

  // Every step is checked again before sending; the first one with a problem is shown.
  const handleSubmit = async () => {
    for (let s = 1; s <= 3; s++) {
      const errors = stepErrors(s);
      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        setStep(s);
        return;
      }
    }
    await creation.submit(canSkipPayment);
  };

  const requestClose = () => {
    if (creation.isCreating) return;
    if (dialogHasInput(formData, logo.logoFile !== null)) setShowCloseConfirmation(true);
    else onClose();
  };

  return {
    ...fields, ...logo, ...creation,
    step, isLastStep: step === DIALOG_STEP_COUNT, enterprisePlan, agencyEligibility, isUserAgent, canSkipPayment,
    showCloseConfirmation, setShowCloseConfirmation,
    handleNext, handleBack, handleSubmit, requestClose,
  };
};

export type AgencyCreationDialog = ReturnType<typeof useAgencyCreationDialog>;
