import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { createJoinRequest, verifyInvitationCode } from '../../../data/agencyApi';
import type { AgencyDetail } from '../../../domain/agencyTypes';
import { errorText } from '../../httpError';
import type { ManagementStatus } from './managementStatus';

interface Options {
  agencies: readonly AgencyDetail[];
  status: ManagementStatus;
  /** The request went out: show it as pending and close the form. */
  onSent: (agency: AgencyDetail | undefined, message: string) => void;
  /** After the confirmation was shown. */
  onDone: () => Promise<void>;
}

/** Picking an agency and sending it a join request with its invitation code (checked first). */
export const useInvitationJoin = ({ agencies, status, onSent, onDone }: Options) => {
  const { t } = useTranslation(['agencies', 'common']);
  const { success } = useNotification();
  const [agencyId, setAgencyId] = useState('');
  const [code, setCode] = useState('');

  const reset = () => { setAgencyId(''); setCode(''); };

  const submit = async () => {
    status.setError('');
    if (!agencyId) {
      status.setError(t('common:ui.agencyManagementSection.pleaseSelectAnAgency', 'Please select an agency'));
      return;
    }
    const typed = code.trim();
    if (!typed) {
      status.setError(t('common:ui.agencyManagementSection.pleaseEnterTheInvitationCode', 'Please enter the invitation code'));
      return;
    }
    try {
      status.setLoading(true);
      const verification = await verifyInvitationCode(agencyId, typed);
      if (!verification.valid) {
        status.setError(verification.message || 'Invalid invitation code for this agency');
        return;
      }
      const message = `Join request with invitation code: ${typed.toUpperCase()}`;
      await createJoinRequest(agencyId, message);
      const agency = agencies.find(a => a._id === agencyId);
      onSent(agency, message);
      reset();
      await success(
        t('agencies:management.requestSentTitle', 'Request Sent!'),
        t('agencies:management.requestSentMessage', 'Your join request has been sent to {{name}}.\n\nYou will be notified when the agency responds.', { name: agency?.name || 'the agency' }),
      );
      await onDone();
    } catch (err) {
      status.setError(errorText(err, 'Failed to process join request. Please check the invitation code and try again.'));
    } finally {
      status.setLoading(false);
    }
  };

  return { agencyId, setAgencyId, code, setCode, reset, submit };
};
