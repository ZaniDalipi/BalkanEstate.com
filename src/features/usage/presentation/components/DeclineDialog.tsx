import React, { useState } from 'react';
import { FormDialog } from '@/src/features/invoices/presentation/components/FormDialog';
import { TextField } from '@/src/features/invoices/presentation/components/Field';
import type { LimitRequest } from '../../domain/limitRequest';
import { useAnswerRequest } from '../hooks/useLimitRequests';
import { useRequestTexts } from '../hooks/useRequestTexts';

const MAX_REASON = 500;

/** Says no, with a reason if staff want to give one. */
export const DeclineDialog: React.FC<{ request: LimitRequest; who: string; onClose: () => void }> = ({ request, who, onClose }) => {
  const { t, refusal, nameOf } = useRequestTexts();
  const [reason, setReason] = useState('');
  const { mutate, isPending, error } = useAnswerRequest(request.id);
  const save = () => mutate({ step: 'decline', body: reason.trim() ? { reason: reason.trim() } : {} }, { onSuccess: onClose });
  return (
    <FormDialog title={t('admin:limitRequests.declineTitle', 'Decline the request')} subtitle={`${who} · ${nameOf(request.name)}`} saveLabel={t('admin:limitRequests.decline', 'Decline')}
      content={reason} isSending={isPending} failure={error ? refusal(error) : undefined} onSubmit={save} onClose={onClose}>
      <TextField label={t('admin:limitRequests.reason', 'Reason (optional, they see it)')} value={reason} onValue={(typed) => setReason(typed.slice(0, MAX_REASON))} disabled={isPending} />
    </FormDialog>
  );
};
