import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

interface SettingsPasswordDialogProps {
  password: string;
  passwordError: string;
  onPasswordChange: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Asks for the admin's password before settings are saved or reset. */
const SettingsPasswordDialog: React.FC<SettingsPasswordDialogProps> = ({ password, passwordError, onPasswordChange, onConfirm, onCancel }) => {
  const { t } = useTranslation(['admin']);
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 dialog-fit">
        <div className="flex items-center gap-3 mb-4">
          <SoftIcon name="lock" className="w-10 h-10 flex-shrink-0" />
          <div>
            <h3 className="text-lg font-bold text-gray-900">{t('admin:settings.confirmPassword')}</h3>
            <p className="text-sm text-gray-500">{t('admin:settings.confirmPasswordDesc')}</p>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">{t('admin:settings.password')}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onConfirm()}
            className={`w-full px-4 py-2.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
              passwordError ? 'border-red-300' : 'border-gray-300'
            }`}
            placeholder={t('admin:settings.enterPassword')}
            autoFocus
          />
          {passwordError && (
            <p className="text-sm text-red-600 mt-1">{passwordError}</p>
          )}
        </div>

        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 font-medium transition-colors"
          >
            {t('admin:confirmations.cancel')}
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
          >
            {t('admin:settings.confirm')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsPasswordDialog;
