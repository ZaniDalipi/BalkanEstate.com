import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { SUBJECT_TYPES, type SubjectType } from '../../../domain/valuationV2Types';
import { AUTOMATED_TYPES, type StepError } from '../../../domain/wizard';

const ICONS: Record<SubjectType, SoftIconName> = {
  apartment: 'building', house: 'home', villa: 'houses', 'luxury-villa': 'crown', 'residential-land': 'area',
  'agricultural-land': 'leaf', commercial: 'store', office: 'clipboard', retail: 'store', warehouse: 'cube',
};
export const TYPE_LABELS: Record<SubjectType, string> = {
  apartment: 'Apartment', house: 'House', villa: 'Villa', 'luxury-villa': 'Luxury villa', 'residential-land': 'Building land',
  'agricultural-land': 'Agricultural land', commercial: 'Commercial', office: 'Office', retail: 'Retail', warehouse: 'Warehouse',
};

interface Props { value: SubjectType | null; onChange: (v: SubjectType) => void; error: StepError | null }

export const TypeStep: React.FC<Props> = ({ value, onChange, error }) => {
  const { t } = useTranslation('valuation');
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold text-neutral-800">{t('v2.type.question', 'What kind of property is it?')}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {SUBJECT_TYPES.map((type) => (
          <button key={type} type="button" aria-pressed={value === type} onClick={() => onChange(type)}
            className={`flex min-h-[64px] items-center gap-3 rounded-2xl px-3 text-left ring-1 transition-[background-color,box-shadow] motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
              value === type ? 'bg-white shadow-[0_6px_18px_rgba(37,99,235,0.15)] ring-primary' : 'bg-white/60 ring-slate-900/10 hover:bg-white'}`}>
            <SoftIcon name={ICONS[type]} className="h-8 w-8 flex-shrink-0" />
            <span className="text-sm font-semibold text-neutral-800">{t(`v2.types.${type}`, TYPE_LABELS[type])}</span>
          </button>
        ))}
      </div>
      {value && !AUTOMATED_TYPES.has(value) && (
        <p className="rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
          {t('v2.type.notAutomated', 'We cannot yet value this type automatically with enough reliability. You can still continue: we will explain why and help you find a local professional.')}
        </p>
      )}
      {error && <p role="alert" className="text-xs font-medium text-red-600">{t(error.key, error.fallback)}</p>}
    </fieldset>
  );
};
