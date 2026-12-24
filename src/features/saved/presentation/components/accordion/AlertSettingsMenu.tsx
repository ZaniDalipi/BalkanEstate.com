import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BellDotIcon } from 'lucide-react';
import { BellIcon } from '@/src/shared/icons';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { AlertFrequency } from '../../hooks/useSavedSearchActions';

interface Props {
  canUseAlerts: boolean;
  alerts: { enabled: boolean; frequency: AlertFrequency; isUpdating: boolean; update: (enabled: boolean, frequency: AlertFrequency) => Promise<void> };
}

const FREQUENCIES = ['instant', 'daily', 'weekly'] as const;

/** Bell button with the e-mail alert switch and frequency; without the plan it goes to pricing. */
const AlertSettingsMenu: React.FC<Props> = ({ canUseAlerts, alerts }) => {
  const { t } = useTranslation(['saved']);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close on a click outside.
  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const save = async (enabled: boolean, frequency: AlertFrequency) => {
    await alerts.update(enabled, frequency);
    setOpen(false);
  };
  const busy = alerts.isUpdating ? 'opacity-50' : '';

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (!canUseAlerts) {
            navigate(paths.pricing());
            return;
          }
          setOpen(!open);
        }}
        className={`p-2 rounded-full transition-colors ${
          alerts.enabled ? 'text-green-600 bg-green-50 hover:bg-green-100' : 'text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600'
        }`}
        title={canUseAlerts ? t('accordion.alertSettings', 'Alert settings') : t('accordion.upgradeForAlerts', 'Upgrade to enable alerts')}
      >
        {alerts.enabled ? <BellIcon className="w-5 h-5" /> : <BellDotIcon className="w-5 h-5" />}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-lg shadow-lg border border-neutral-200 z-50 p-3">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-neutral-700">{t('accordion.emailAlerts', 'Email alerts')}</span>
            <button
              onClick={() => save(!alerts.enabled, alerts.frequency)}
              disabled={alerts.isUpdating}
              className={`relative w-10 h-5 rounded-full transition-colors ${alerts.enabled ? 'bg-green-500' : 'bg-neutral-300'} ${busy}`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${
                  alerts.enabled ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>

          {alerts.enabled && (
            <div className="space-y-1">
              <p className="text-xs text-neutral-500 mb-2">{t('accordion.frequency', 'Frequency')}</p>
              {FREQUENCIES.map((freq) => (
                <button
                  key={freq}
                  onClick={() => save(true, freq)}
                  disabled={alerts.isUpdating}
                  className={`w-full text-left px-3 py-1.5 rounded text-sm transition-colors ${
                    alerts.frequency === freq ? 'bg-primary text-white' : 'hover:bg-neutral-100 text-neutral-700'
                  } ${busy}`}
                >
                  {t(`accordion.${freq}`, freq.charAt(0).toUpperCase() + freq.slice(1))}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AlertSettingsMenu;
