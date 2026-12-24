import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { createAgency, uploadAgencyLogo } from '../../../data/agencyApi';
import { dialogAnswersForCreate, type DialogFormData } from '../../../domain/agencyDialogForm';
import { errorText } from '../../httpError';

type AgencyAnswers = ReturnType<typeof dialogAnswersForCreate>;

interface Outcome {
  /** The success message's default wording. */
  createdDefault: string;
  /** The message when the answer names no agency. */
  noAgency: string;
  /** The message's fallback when the request fails. */
  failed: string;
  /** Also forget the pending agency (it was paid for). */
  clearPending: boolean;
}

/**
 * Creating the agency: at once with Enterprise, otherwise after the payment
 * window succeeds. Then the logo (a failed logo does not stop it), the user
 * refreshed for dashboard access, and the agency's page opened.
 */
export const useDialogCreate = (
  formData: DialogFormData,
  logoFile: File | null,
  onClose: () => void,
  onAgencyCreated: (agencyId: string) => void,
) => {
  const { t } = useTranslation(['agents', 'common']);
  const { dispatch, checkAuthStatus } = useAppContext();
  const [isCreating, setIsCreating] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [showPaymentWindow, setShowPaymentWindow] = useState(false);
  const [pendingAgencyData, setPendingAgencyData] = useState<AgencyAnswers | null>(null);

  const create = async (answers: AgencyAnswers, outcome: Outcome) => {
    setIsCreating(true);
    try {
      const result = await createAgency(answers);
      if (!(result && (result.agency || result._id || result.id))) {
        setGlobalError(outcome.noAgency);
        return;
      }
      const agencyId = result.agency?._id || result._id || '';
      if (logoFile) {
        await uploadAgencyLogo(agencyId, logoFile).catch(err => console.warn('Agency logo upload failed:', err));
      }
      // The creator gets dashboard access right away.
      await checkAuthStatus();
      dispatch({ type: 'SHOW_ALERT', payload: {
        type: 'success',
        title: t('agents:agencyCreation.alerts.createdTitle', 'Agency Created!'),
        message: t('agents:agencyCreation.alerts.createdMessage', { name: answers.name, defaultValue: outcome.createdDefault }),
      } });
      if (outcome.clearPending) dispatch({ type: 'SET_PENDING_AGENCY_DATA', payload: null });
      onClose();
      const slug = result.agency?.slug;
      navigate(slug ? paths.agency(slug) : paths.agencyDashboard());
      onAgencyCreated(agencyId);
    } catch (err) {
      setGlobalError(errorText(err, outcome.failed));
    } finally {
      setIsCreating(false);
    }
  };

  const submit = async (canSkipPayment: boolean) => {
    setGlobalError('');
    const answers = dialogAnswersForCreate(formData);
    if (canSkipPayment) {
      const failed = t('agents:agencyCreation.alerts.createFailed', 'Failed to create agency. Please try again.');
      await create(answers, {
        createdDefault: `Your agency "${answers.name}" has been created successfully.`,
        noAgency: failed, failed, clearPending: false,
      });
      return;
    }
    // No Enterprise: the answers wait for the payment.
    setPendingAgencyData(answers);
    dispatch({ type: 'SET_PENDING_AGENCY_DATA', payload: answers });
    setShowPaymentWindow(true);
  };

  const handlePaymentSuccess = async (_paymentIntentId: string) => {
    setShowPaymentWindow(false);
    if (!pendingAgencyData) return;
    await create(pendingAgencyData, {
      createdDefault: `Your agency "${pendingAgencyData.name}" has been created.`,
      noAgency: t('agents:agencyCreation.alerts.paymentSucceededButFailed', 'Payment succeeded but agency creation failed. Please contact support.'),
      failed: 'Payment succeeded but agency creation failed.',
      clearPending: true,
    });
    setPendingAgencyData(null);
  };

  const handlePaymentError = (msg: string) => {
    setGlobalError(t('agents:agencyCreation.alerts.paymentFailed', { error: msg, defaultValue: `Payment failed: ${msg}` }));
    setShowPaymentWindow(false);
  };

  const closePayment = () => {
    setShowPaymentWindow(false);
    setPendingAgencyData(null);
  };

  return { isCreating, globalError, setGlobalError, showPaymentWindow, submit, handlePaymentSuccess, handlePaymentError, closePayment };
};
