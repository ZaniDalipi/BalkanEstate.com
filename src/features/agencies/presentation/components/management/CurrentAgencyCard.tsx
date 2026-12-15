import React from 'react';
import { useTranslation } from 'react-i18next';

interface Props {
  label: string;
  isIndependent: boolean;
  showActions: boolean;
  busy: boolean;
  onJoin: () => void;
  onLeave: () => void;
}

/** The agent's current agency, with Join/Switch and (in an agency) Leave. */
const CurrentAgencyCard: React.FC<Props> = ({ label, isIndependent, showActions, busy, onJoin, onLeave }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-semibold text-gray-900">{t('agencies:management.currentAgency', 'Current Agency')}</h4>
          <p className="text-lg font-bold text-blue-600 mt-1">{label}</p>
        </div>
        {showActions && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onJoin}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-colors"
            >
              {isIndependent ? t('agencies:management.joinAnAgency', 'Join an Agency') : t('agencies:management.switchAgency', 'Switch Agency')}
            </button>
            {!isIndependent && (
              <button
                type="button"
                onClick={onLeave}
                disabled={busy}
                className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t('agencies:management.leaveAgency', 'Leave Agency')}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CurrentAgencyCard;
