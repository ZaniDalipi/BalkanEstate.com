import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { VideoChoice } from './videoChoices';

interface ChoiceGridProps<T extends string> {
  label: React.ReactNode;
  /** Translation group under `seller:ui.videoGenerator.` (quality, background, music). */
  group: string;
  options: VideoChoice<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A two-column set of option cards, one of them selected. */
function ChoiceGrid<T extends string>({ label, group, options, value, onChange }: ChoiceGridProps<T>) {
  const { t } = useTranslation();
  return (
    <div>
      <label className="block text-sm font-medium text-neutral-700 mb-3">{label}</label>
      <div className="grid grid-cols-2 gap-3">
        {options.map((option) => (
          <button
            key={option.value}
            onClick={() => onChange(option.value)}
            className={`p-3 rounded-lg border-2 transition-all text-left ${
              value === option.value
                ? 'border-primary bg-primary/5'
                : 'border-neutral-200 hover:border-neutral-300'
            }`}
          >
            {option.icon && <SoftIcon name={option.icon} className="w-7 h-7 mb-1" />}
            <span className="text-sm font-medium block text-neutral-800">{t(`seller:ui.videoGenerator.${group}.${option.value}.label`, option.label)}</span>
            <span className="text-xs text-neutral-500">{t(`seller:ui.videoGenerator.${group}.${option.value}.description`, option.description)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default ChoiceGrid;
