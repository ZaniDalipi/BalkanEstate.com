import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  busy: boolean;
  submitDisabled: boolean;
  onCancel: () => void;
  onSubmit: () => void;
  submitClassName: string;
  children: React.ReactNode;
}

/** Cancel and the form's submit button (its label passed as children). */
const JoinFormActions: React.FC<Props> = ({ busy, submitDisabled, onCancel, onSubmit, submitClassName, children }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="flex gap-3 pt-2">
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
      >
        {t('common:cancel', 'Cancel')}
      </button>
      <button
        type="button"
        onClick={onSubmit}
        disabled={submitDisabled}
        className={`flex-1 px-4 py-3 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium ${submitClassName}`}
      >
        {children}
      </button>
    </div>
  );
};

export default JoinFormActions;
