import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { SoftIcon } from '@/src/shared/illustrations';

/** Signs out on every device, after a confirmation, and goes back to search. */
const LogoutAllCard: React.FC<{ logoutAllDevices: () => Promise<void> }> = ({ logoutAllDevices }) => {
  const { t } = useTranslation(['account']);
  const { confirm } = useConfirmation();

  const logoutAll = async () => {
    const confirmed = await confirm({
      title: t('security.logoutAllDevicesTitle', 'Logout All Devices'),
      message: t('security.confirmLogoutAllDevices'),
      confirmLabel: t('security.logoutButton', 'Logout All'),
      cancelLabel: t('security.cancelButton', 'Cancel'),
      type: 'warning',
    });
    if (!confirmed) return;
    await logoutAllDevices();
    navigate(paths.search());
  };

  return (
    <div className="bg-yellow-50/60 backdrop-blur-sm border border-yellow-200/50 rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
        <div className="flex-1">
          <h4 className="font-semibold text-yellow-800 text-sm">{t('security.logoutAllDevices')}</h4>
          <p className="text-sm text-yellow-700 mt-1">{t('security.logoutAllDevicesDescription')}</p>
          <button
            type="button"
            onClick={() => void logoutAll()}
            className="mt-3 px-4 py-2 bg-yellow-600/80 backdrop-blur-sm text-white font-medium rounded-xl hover:bg-yellow-600 transition-all shadow-lg shadow-yellow-600/20 border border-yellow-500/30 text-sm"
          >
            {t('security.logoutAllDevices')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutAllCard;
