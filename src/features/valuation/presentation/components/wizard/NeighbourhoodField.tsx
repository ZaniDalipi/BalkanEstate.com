import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { applyNeighbourhood } from '../../../domain/neighbourhoods';
import type { WizardDraft } from '../../../domain/wizard';
import { useNeighbourhoodOptions } from '../../hooks/useNeighbourhoodOptions';
import { SHIMMER } from '../styles';
import { SelectField, TextField } from './fields';

const OTHER = '__other';

interface Props { draft: WizardDraft; countryName: string | undefined; update: (p: Partial<WizardDraft>) => void }

/** Pick the neighbourhood from the city's list (as in Explore cities), or type one that is not listed. */
export const NeighbourhoodField: React.FC<Props> = ({ draft, countryName, update }) => {
  const { t, i18n } = useTranslation('valuation');
  const { options, isLoading } = useNeighbourhoodOptions(draft.city, countryName, i18n.language);
  const listed = options.find((o) => o.name === draft.neighbourhood);
  const [typing, setTyping] = useState(false);
  const label = t('v2.location.neighbourhood', 'Neighbourhood (optional)');

  if (isLoading) {
    return (
      <div className="space-y-1.5" aria-busy="true">
        <span className="block text-sm font-semibold text-neutral-800">{label}</span>
        <div className={`h-12 ${SHIMMER}`} />
      </div>
    );
  }

  const freeText = (
    <TextField label={options.length ? t('v2.location.neighbourhoodOther', 'Your neighbourhood') : label} value={draft.neighbourhood}
      onChange={(v) => update({ neighbourhood: v, precision: draft.lat === null ? (v.trim() ? 'neighbourhood' : 'city') : draft.precision })} />
  );
  if (!options.length) return freeText;

  const selectValue = listed ? listed.name : typing || draft.neighbourhood ? OTHER : '';
  return (
    <div className="space-y-3">
      <SelectField label={label} value={selectValue}
        hint={listed && !draft.pinned ? t('v2.location.neighbourhoodCentred', 'We will compare with homes around the centre of {{name}}. Pin the exact spot below for a closer match.', { name: listed.name }) : undefined}
        onChange={(v) => {
          setTyping(v === OTHER);
          if (v === OTHER) update({ ...applyNeighbourhood(draft, null), neighbourhood: '' });
          else update(applyNeighbourhood(draft, options.find((o) => o.name === v) ?? null));
        }}
        options={[
          { value: '', label: t('v2.location.chooseNeighbourhood', 'Choose a neighbourhood') },
          ...options.map((o) => ({ value: o.name, label: o.name })),
          { value: OTHER, label: t('v2.location.notListed', 'Not listed — type it') },
        ]} />
      {selectValue === OTHER && freeText}
    </div>
  );
};
