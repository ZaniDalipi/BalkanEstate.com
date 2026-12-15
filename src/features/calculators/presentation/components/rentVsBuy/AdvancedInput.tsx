import React, { useState } from 'react';
import { InfoIcon } from 'lucide-react';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

interface TooltipProps {
  content: string;
}

const Tooltip: React.FC<TooltipProps> = ({ content }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <div className="relative inline-block">
      <InfoIcon 
        className="w-4 h-4 text-neutral-400 cursor-help"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      />
      {showTooltip && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-neutral-800 text-white text-xs rounded-lg w-64 z-10">
          {content}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-neutral-800"></div>
        </div>
      )}
    </div>
  );
};

export const AdvancedInput: React.FC<{
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  unit: string;
  tooltip?: string;
  validate?: (value: number) => boolean;
  invalidValueText?: string;
}> = ({ label, value, onChange, placeholder, unit, tooltip, validate, invalidValueText = 'Invalid value' }) => {
  const id = `rvb-${label.toLowerCase().replace(/\s/g, '-')}`;
  const [error, setError] = useState('');

  const handleChange = (newValue: string) => {
    onChange(newValue);

    if (validate) {
      const numValue = Number(newValue);
      if (newValue && !validate(numValue)) {
        setError(invalidValueText);
      } else {
        setError('');
      }
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5">
        <label htmlFor={id} className="text-[11px] text-neutral-600 font-medium leading-tight">{label}</label>
        {tooltip && <Tooltip content={tooltip} />}
      </div>
      <div className="relative">
        <input
          type="number"
          id={id}
          step="0.1"
          placeholder={placeholder}
          value={value}
          onChange={e => handleChange(e.target.value)}
          className={`w-full text-sm font-semibold bg-neutral-50 border rounded-lg p-2.5 text-right pr-12 focus:ring-2 focus:ring-primary/20 focus:border-primary text-neutral-900 transition-all ${
            error ? 'border-red-300 bg-red-50' : 'border-neutral-200'
          }`}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-neutral-500 font-medium pointer-events-none">{unit}</span>
        {error && (
          <div className="text-red-500 text-[10px] mt-1">{error}</div>
        )}
      </div>
    </div>
  );
};

// Group header component for advanced settings
export const SettingsGroup: React.FC<{
  icon: SoftIconName;
  title: string;
  children: React.ReactNode;
}> = ({ icon, title, children }) => (
  <div className="space-y-3">
    <div className="flex items-center gap-2 pb-1 border-b border-neutral-100">
      <SoftIcon name={icon} className="w-5 h-5" />
      <h4 className="text-xs font-bold text-neutral-700 uppercase tracking-wide">{title}</h4>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {children}
    </div>
  </div>
);

