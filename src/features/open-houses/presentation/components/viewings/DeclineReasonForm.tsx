import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  reason: string;
  onReasonChange: (reason: string) => void;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Declining (or cancelling) a viewing, with an optional reason for the visitor. */
const DeclineReasonForm: React.FC<Props> = ({ reason, onReasonChange, busy, onConfirm, onCancel }) => {
  const { t } = useTranslation(['common', 'property']);
  const id = React.useId();
  return (
    <div className="bg-white/40 backdrop-blur-sm border border-white/40 rounded-xl p-4 mb-3 space-y-3">
      <label htmlFor={id} className="block text-sm font-medium text-neutral-700">
        {t('property:viewings.declineReason', 'Reason for declining (optional)')}
      </label>
      <textarea
        id={id}
        value={reason}
        onChange={e => onReasonChange(e.target.value)}
        placeholder={t('property:viewings.declineReasonPlaceholder', 'e.g., The time slot is no longer available...')}
        className="w-full px-3 py-2 bg-white/40 backdrop-blur-sm border border-white/50 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
        rows={2}
      />
      <div className="flex gap-2">
        <button
          onClick={onConfirm}
          disabled={busy}
          className="px-4 py-2 bg-red-500/80 text-white text-sm font-medium rounded-xl hover:bg-red-600 transition-all disabled:opacity-50"
        >
          {busy ? t('property:viewings.declining', 'Declining...') : t('property:viewings.confirmDecline', 'Confirm Decline')}
        </button>
        <button
          onClick={onCancel}
          className="px-4 py-2 bg-white/50 text-neutral-600 text-sm font-medium rounded-xl hover:bg-white/70 transition-all border border-white/50"
        >
          {t('common:cancel', 'Cancel')}
        </button>
      </div>
    </div>
  );
};

export default DeclineReasonForm;
