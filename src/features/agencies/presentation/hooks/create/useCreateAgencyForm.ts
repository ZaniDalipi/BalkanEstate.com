import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useDraftAutosave, useFormDraft } from '@/src/shared/hooks/useFormDraft';
import { enterKeyAction } from '@/src/shared/utils/formEnterKey';
import { canCreateAgency } from '@/src/shared/utils/subscriptionHelpers';
import { canSkipAgencyPayment } from '../../../domain/agencyCheckout';
import {
  answersForPayment, CREATE_AGENCY_STEPS, createStepError, hasMeaningfulInput, type AgencyFormData,
} from '../../../domain/agencyCreateForm';
import { isAgentUser } from '../../../domain/agencyManagement';
import { agencyDraftKey } from '../../drafts/agencyDraft';
import { useAgencyFormFields } from './useAgencyFormFields';
import { useLogoFile } from './useLogoFile';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** What the form keeps on this device until the agency is created (not the logo file). */
interface AgencyDraft {
  formData: AgencyFormData;
  currentStep: number;
}

const STEP_ERRORS = {
  nameRequired: 'Agency name is required',
  locationRequired: 'City and country are required',
  emailRequired: 'Email is required',
} as const;

/**
 * The create-agency page: 4 steps, each checked before the next; a draft kept
 * on this device; then the answers go to payment (or, with Enterprise active,
 * to the confirmation).
 */
export const useCreateAgencyForm = () => {
  const { t } = useTranslation(['agencies', 'common', 'modals']);
  const { state } = useAppContext();
  const user = state.currentUser;
  const [error, setError] = useState('');
  const draft = useFormDraft<AgencyDraft>(user?.id ? agencyDraftKey(user.id) : null);
  const [currentStep, setCurrentStep] = useState(draft.restored?.currentStep ?? 1);
  const fields = useAgencyFormFields(draft.restored?.formData);
  const logo = useLogoFile({
    invalidType: t('create.errors.logoInvalidType', 'Please upload a JPEG, PNG, WebP, or SVG image'),
    tooLarge: t('create.errors.logoTooLarge', 'Logo must be under 5MB'),
  }, setError);
  const { formData } = fields;

  const agencyEligibility = canCreateAgency(user?.subscription, user?.availableRoles, {
    role: user?.role, agentId: user?.agentId, licenseNumber: user?.licenseNumber,
  });
  const isUserAgent = !!user && isAgentUser(user);
  const canSkipPayment = canSkipAgencyPayment(user);
  const hasUnsavedChanges = hasMeaningfulInput(formData, logo.logoFile !== null);

  // Moving on to payment is the next step, not leaving the form.
  const continuingRef = useRef(false);
  useDraftAutosave<AgencyDraft | null>(draft, hasUnsavedChanges ? { formData, currentStep } : null, null);

  const validateStep = (step: number) => {
    const problem = createStepError(step, formData);
    setError(problem ? t(`create.errors.${problem}`, STEP_ERRORS[problem]) : '');
    return !problem;
  };
  const goTo = (step: number) => {
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const handleNextStep = () => {
    if (validateStep(currentStep) && currentStep < CREATE_AGENCY_STEPS) goTo(currentStep + 1);
  };
  const handlePrevStep = () => {
    if (currentStep > 1) goTo(currentStep - 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(currentStep)) return;
    // The logo file cannot go into the session: the confirmation or the dialog asks for it.
    dialogActions.setPendingAgencyData(answersForPayment(formData, !!logo.logoFile));
    continuingRef.current = true;
    navigate(canSkipPayment ? paths.createAgencyConfirm() : paths.createAgencyPayment());
  };

  // Enter does not send the form; Ctrl/⌘+Enter moves to the next step, and on the last one sends it.
  const onAgencyFormKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const action = enterKeyAction({
      key: e.key, ctrlKey: e.ctrlKey, metaKey: e.metaKey,
      isComposing: e.nativeEvent.isComposing, targetTag: (e.target as HTMLElement).tagName ?? '',
    });
    if (action === 'ignore') return;
    e.preventDefault();
    if (action !== 'submit') return;
    if (currentStep < CREATE_AGENCY_STEPS) handleNextStep();
    else e.currentTarget.requestSubmit();
  };

  const discardDraft = () => {
    draft.discard();
    setCurrentStep(1);
    fields.resetToProfile();
  };
  const discardOnLeave = () => {
    draft.finish();
    dialogActions.setPendingAgencyData(null);
  };

  return {
    ...fields, ...logo,
    error, currentStep, totalSteps: CREATE_AGENCY_STEPS, draft, continuingRef, hasUnsavedChanges,
    agencyEligibility, isUserAgent, canSkipPayment,
    handleNextStep, handlePrevStep, handleSubmit, onAgencyFormKeyDown, discardDraft, discardOnLeave,
  };
};

export type CreateAgencyForm = ReturnType<typeof useCreateAgencyForm>;
