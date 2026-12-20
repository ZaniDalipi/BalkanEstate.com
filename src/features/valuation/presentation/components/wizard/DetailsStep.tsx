import React from 'react';
import { useTranslation } from 'react-i18next';
import { fieldsFor, type DetailField, type StepError, type TriState, type WizardDraft } from '../../../domain/wizard';
import { SelectField, TextField, TriStateField } from './fields';
import { ViewsField } from './ViewsField';

interface Props { draft: WizardDraft; update: (p: Partial<WizardDraft>) => void; error: StepError | null }

type NumericField = 'areaSqm' | 'landAreaSqm' | 'bedrooms' | 'bathrooms' | 'floor' | 'totalFloors' | 'yearBuilt' | 'renovationYear';
type TriField = 'hasElevator' | 'hasParking' | 'hasBalcony' | 'hasGarden' | 'hasPool';

const NUMERIC: Record<NumericField, { label: string; suffix?: string }> = {
  areaSqm: { label: 'Living area', suffix: 'm²' }, landAreaSqm: { label: 'Plot area', suffix: 'm²' },
  bedrooms: { label: 'Bedrooms' }, bathrooms: { label: 'Bathrooms' }, floor: { label: 'Floor' },
  totalFloors: { label: 'Floors in the building' }, yearBuilt: { label: 'Year built' }, renovationYear: { label: 'Last renovated' },
};
const TRI: Record<TriField, string> = {
  hasElevator: 'Elevator', hasParking: 'Parking space', hasBalcony: 'Balcony or terrace', hasGarden: 'Garden', hasPool: 'Swimming pool',
};
const CONDITIONS = ['new', 'excellent', 'good', 'fair', 'needs-renovation'] as const;
const CONDITION_LABELS: Record<(typeof CONDITIONS)[number], string> = {
  new: 'New', excellent: 'Excellent', good: 'Good', fair: 'Fair', 'needs-renovation': 'Needs renovation',
};

export const DetailsStep: React.FC<Props> = ({ draft, update, error }) => {
  const { t } = useTranslation('valuation');
  const fields = fieldsFor(draft.propertyType);
  const err = (f: DetailField) => (error?.field === f ? t(error.key, error.fallback) : null);
  const numeric = fields.filter((f): f is NumericField => f in NUMERIC);
  const tri = fields.filter((f): f is TriField => f in TRI);

  return (
    <div className="space-y-5">
      <p className="text-sm text-neutral-600">{t('v2.details.unknownHint', 'Only the area is required. Leave anything you are unsure of empty or answer "Don\'t know" — we will tell you what it would have changed.')}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {numeric.map((f) => (
          <TextField key={f} label={t(`v2.fields.${f}`, NUMERIC[f].label)} value={draft[f]} suffix={NUMERIC[f].suffix}
            inputMode={f === 'areaSqm' || f === 'landAreaSqm' ? 'decimal' : 'numeric'} error={err(f)}
            onChange={(v) => update({ [f]: v } as Partial<WizardDraft>)} />
        ))}
        {fields.includes('condition') && (
          <SelectField label={t('v2.fields.condition', 'Condition')} value={draft.condition} onChange={(condition) => update({ condition })}
            options={[{ value: '', label: t('v2.common.unknown', "Don't know") }, ...CONDITIONS.map((c) => ({ value: c, label: t(`v2.conditions.${c}`, CONDITION_LABELS[c]) }))]} />
        )}
      </div>
      {tri.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {tri.map((f) => (
            <TriStateField key={f} label={t(`v2.fields.${f}`, TRI[f])} value={draft[f]} onChange={(v: TriState) => update({ [f]: v } as Partial<WizardDraft>)} />
          ))}
        </div>
      )}
      {fields.includes('views') && <ViewsField value={draft.views} onChange={(views) => update({ views })} />}
    </div>
  );
};
