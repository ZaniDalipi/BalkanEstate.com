import React from 'react';
import { useTranslation } from 'react-i18next';
import type { PropertyCondition } from '../../../domain/valuation';

/** Condition options; the key under `valuation:conditions.` */
const CONDITIONS: [PropertyCondition, string][] = [
  ['new', 'new'], ['excellent', 'excellent'], ['good', 'good'], ['fair', 'fair'], ['needs-renovation', 'needsRenovation'],
];

interface ConditionPickerProps {
  value?: PropertyCondition;
  /** Picking the chosen condition again clears it. */
  onChange: (condition: PropertyCondition | undefined) => void;
}

/** Section 4: the property's condition (optional). */
const ConditionPicker: React.FC<ConditionPickerProps> = ({ value, onChange }) => {
  const { t } = useTranslation(['valuation']);
  const conditions = CONDITIONS.map(([v, key]) => ({ value: v, label: t(`valuation:conditions.${key}`) }));
  return (
  <div className="space-y-3">
    <label className="block text-sm font-semibold text-neutral-700">
      {t('valuation:form.condition')}
    </label>
    <div className="flex flex-wrap gap-2">
      {conditions.map((c) => (
        <button
          key={c.value}
          type="button"
          onClick={() => onChange(value === c.value ? undefined : c.value)}
          className={`px-4 py-2.5 text-sm font-medium rounded-full border-2 transition-all ${
            value === c.value
              ? 'bg-primary text-white border-primary shadow-md'
              : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary/50'
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  </div>
  );
};

export default ConditionPicker;
