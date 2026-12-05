import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { PasswordToggle } from './PasswordField';
import { useDeleteAccount } from './useDeleteAccount';

/** Deletes the account for good, asking for the password when it has one. */
const DeleteAccountSection: React.FC = () => {
  const { t } = useTranslation(['account']);
  const d = useDeleteAccount();
  const [show, setShow] = useState(false);

  return (
    <div className="bg-red-50/60 backdrop-blur-sm border border-red-200/50 rounded-2xl p-6">
      <div className="flex items-start gap-3 mb-4">
        <SoftIcon name="trash" className="w-6 h-6 flex-shrink-0" />
        <div>
          <h4 className="font-semibold text-red-800 text-sm">{t('security.deleteAccount', 'Delete Account')}</h4>
          <p className="text-sm text-red-700 mt-1">
            {t('security.deleteAccountDescription', 'Permanently delete your account and all associated data. This action cannot be undone.')}
          </p>
        </div>
      </div>

      {d.hasPassword && (
        <div className="mb-4">
          <label htmlFor="deletePassword" className="block text-sm font-medium text-red-800 mb-1">
            {t('security.enterPasswordToConfirm', 'Enter your password to confirm')}
          </label>
          <div className="relative max-w-sm">
            <input
              type={show ? 'text' : 'password'}
              id="deletePassword"
              value={d.password}
              onChange={(e) => d.setPassword(e.target.value)}
              placeholder={t('security.password', 'Password')}
              className="w-full px-4 py-2 pr-10 border border-red-200 rounded-xl text-sm focus:ring-2 focus:ring-red-300 focus:border-red-300 bg-white/60 backdrop-blur-sm"
              disabled={d.busy}
            />
            <PasswordToggle show={show} onToggle={() => setShow(s => !s)} />
          </div>
        </div>
      )}

      {d.error && (
        <div role="alert" className="mb-4 p-3 bg-red-100/60 border border-red-300/50 rounded-xl flex items-start gap-2">
          <SoftIcon name="warning" className="w-5 h-5 flex-shrink-0" />
          <p className="text-sm text-red-700">{d.error}</p>
        </div>
      )}

      <button
        type="button"
        onClick={d.remove}
        disabled={d.busy || (d.hasPassword && !d.password.trim())}
        className="px-5 py-2.5 bg-red-600/80 backdrop-blur-sm text-white font-medium rounded-xl hover:bg-red-600 transition-all shadow-lg shadow-red-600/20 border border-red-500/30 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {d.busy ? t('security.deleting', 'Deleting...') : t('security.deleteAccount', 'Delete Account')}
      </button>
    </div>
  );
};

export default DeleteAccountSection;
