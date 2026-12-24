import React from 'react';
import { useTranslation } from 'react-i18next';

/** The colour presets for the plan's card. */
const PlanColorPresets: React.FC<{ onApplyPreset: (preset: 'purple' | 'cyan' | 'amber' | 'gray' | 'slate') => void }> = ({ onApplyPreset }) => {
  const { t } = useTranslation(['admin', 'common']);
  return (
    <div className="mt-4">
      <label className="block text-sm text-gray-700 mb-2">{t('admin:promotionPlans.colorPreset', 'Color Preset')}</label>
      <div className="flex gap-2">
        {(['purple', 'cyan', 'amber', 'gray', 'slate'] as const).map((preset) => (
          <button
            key={preset}
            onClick={() => onApplyPreset(preset)}
            className={`w-8 h-8 rounded-lg border-2 transition-all ${
              preset === 'purple' ? 'bg-purple-500' :
              preset === 'cyan' ? 'bg-cyan-500' :
              preset === 'amber' ? 'bg-amber-500' :
              preset === 'gray' ? 'bg-gray-400' :
              'bg-slate-800'
            } `}
            title={preset}
          />
        ))}
      </div>
    </div>
  );
};

export default PlanColorPresets;
