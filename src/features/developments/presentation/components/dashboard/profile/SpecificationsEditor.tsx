import React from 'react';
import { useTranslation } from 'react-i18next';
import { SPEC_CATEGORIES, type Development } from '../../../../domain/types';
import { PROFILE_LIMITS, validateSpecifications, type SpecRow } from '../../../../domain/validation/residenceProfileValidation';
import { ProfileCard } from './ProfileCard';
import { AddRowButton, ListError, PROFILE_INPUT, ProfileField, ProfileRow } from './ProfileControls';
import { specPayload, specRows } from './profileRows';
import { useProfileSection } from './useProfileSection';

const payload = (rows: SpecRow[]) => specPayload(rows);

/** "Specifications & finishes": what each part of the building is made of. */
export const SpecificationsEditor: React.FC<{ development: Development; canEdit: boolean }> = ({ development, canEdit }) => {
  const { t } = useTranslation('developments');
  const s = useProfileSection({ development, read: specRows, validate: validateSpecifications, payload, field: 'specifications' });
  const rows = s.value;
  const setRow = (i: number, patch: Partial<SpecRow>) => s.change(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const category = (c: string) => t(`profile.specs.category.${c}`);

  return (
    <ProfileCard
      id="profile-specs"
      title={t('profile.specs.title', 'Specifications & finishes')}
      intro={t('profile.specs.intro', 'How the residence is built: windows, heating, façade, insulation, lifts, seismic class… Buyers compare these between projects.')}
      canEdit={canEdit}
      dirty={s.dirty}
      saved={s.saved}
      saving={s.saving}
      formError={s.formError}
      onSave={() => void s.save()}
      onDiscard={s.discard}
    >
      <ListError error={s.errors.specifications} />
      {rows.map((r, i) => (
        <ProfileRow key={i} onRemove={() => s.change(rows.filter((_, j) => j !== i))} removeLabel={t('profile.remove', { n: i + 1, defaultValue: 'Remove line {{n}}' })}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <ProfileField id={`spec-${i}-category`} label={t('profile.specs.category.label', 'Part')} error={s.errors[`specifications.${i}.category`]}>
              <select className={PROFILE_INPUT} value={r.category} onChange={(e) => setRow(i, { category: e.target.value as SpecRow['category'] })}>
                <option value="">{t('profile.choose', 'Choose…')}</option>
                {SPEC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{category(c)}</option>
                ))}
              </select>
            </ProfileField>
            <ProfileField id={`spec-${i}-text`} label={t('profile.specs.text', 'What it is')} error={s.errors[`specifications.${i}.text`]}>
              <input className={PROFILE_INPUT} value={r.text} maxLength={PROFILE_LIMITS.specText} placeholder={t('profile.specs.placeholder', 'e.g. Triple-glazed PVC windows, Rehau')} onChange={(e) => setRow(i, { text: e.target.value })} />
            </ProfileField>
          </div>
        </ProfileRow>
      ))}
      <AddRowButton full={rows.length >= PROFILE_LIMITS.specs} label={t('profile.specs.add', 'Add a specification')} onClick={() => s.change([...rows, { category: '', text: '' }])} />
    </ProfileCard>
  );
};
