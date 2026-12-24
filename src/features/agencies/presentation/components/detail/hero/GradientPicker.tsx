import React from 'react';
import { XMarkIcon } from '@/src/shared/icons';
import { GRADIENT_PRESETS, isPresetSelected } from '../../../../domain/agencyGradient';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

interface GradientPickerProps {
  selected?: string;
  onSelect: (presetId: string) => void;
  onClose: () => void;
}

/** The banner gradients to choose from, the current one ticked. */
const GradientPicker: React.FC<GradientPickerProps> = ({ selected, onSelect, onClose }) => {
  const t = useAgencyT();
  return (
    <div className="border-t border-slate-200 p-4 max-h-72 overflow-y-auto">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-900">{t('banner.chooseGradient')}</h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors">
          <XMarkIcon className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {GRADIENT_PRESETS.map(preset => (
          <button
            key={preset.id}
            onClick={() => onSelect(preset.id)}
            className="group relative h-16 rounded-xl overflow-hidden border-2 border-slate-200 hover:border-primary transition-all duration-300 hover:scale-[1.02]"
          >
            <div className="absolute inset-0" style={{ backgroundImage: preset.css }} />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-white font-medium text-xs drop-shadow-lg">{t(`agencyDetails:gradients.${preset.id}`, preset.name)}</span>
            </div>
            {isPresetSelected(selected, preset) && (
              <div className="absolute top-1 right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow">
                <svg className="w-2.5 h-2.5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              </div>
            )}
          </button>
        ))}
      </div>
      <p className="text-xs text-slate-500 mt-2 text-center">{t('banner.customImageHint')}</p>
    </div>
  );
};

export default GradientPicker;
