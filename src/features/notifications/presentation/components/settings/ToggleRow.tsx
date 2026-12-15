import React from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2 } from 'lucide-react';

export interface ToggleRowProps {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  disabled?: boolean;
  loading?: boolean;
  badge?: 'always-on' | 'blocked';
  onChange?: (checked: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ icon, label, description, checked, disabled, loading, badge, onChange }) => {
  const { t } = useTranslation();
  return (
  <div className="flex items-center justify-between gap-4 py-3.5 px-4 rounded-2xl hover:bg-white/20 transition-colors group">
    <div className="flex items-center gap-3 min-w-0">
      <span className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-xl transition-colors ${checked ? 'bg-primary/10 text-primary' : 'bg-neutral-100/60 text-neutral-400'}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-sm font-semibold text-neutral-800">{label}</p>
          {badge === 'always-on' && (
            <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium">{t('account:ui.notificationSettingsSection.alwaysOn', 'Always on')}</span>
          )}
          {badge === 'blocked' && (
            <span className="text-xs px-2 py-0.5 bg-red-100 text-red-700 rounded-full font-medium">{t('account:ui.notificationSettingsSection.blocked', 'Blocked')}</span>
          )}
        </div>
        <p className="text-xs text-neutral-500 mt-0.5 leading-relaxed">{description}</p>
      </div>
    </div>

    {loading ? (
      <Loader2 className="w-5 h-5 text-primary animate-spin flex-shrink-0" />
    ) : (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange?.(!checked)}
        className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-40 disabled:cursor-not-allowed ${
          checked ? 'bg-primary' : 'bg-neutral-200'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    )}
  </div>
);
};

export default ToggleRow;
