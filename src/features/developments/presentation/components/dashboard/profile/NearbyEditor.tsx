import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { NEARBY_KINDS, TRAVEL_MODES, type Development, type NearbyKind } from '../../../../domain/types';
import { PROFILE_LIMITS, validateNearby, type NearbyRow } from '../../../../domain/validation/residenceProfileValidation';
import { NearbySuggestions } from './NearbySuggestions';
import { ProfileCard } from './ProfileCard';
import { AddRowButton, ListError, PROFILE_INPUT, ProfileField, ProfileRow } from './ProfileControls';
import { nearbyPayload, nearbyRows, placeToRow } from './profileRows';
import { useNearbySuggestions } from './useNearbySuggestions';
import { useProfileSection } from './useProfileSection';

const EMPTY: NearbyRow = { kind: '', name: '', minutes: '', mode: 'walk' };

/** "What's nearby": places with the travel time; suggestions from the map can be added and adjusted. */
export const NearbyEditor: React.FC<{ development: Development; canEdit: boolean }> = ({ development, canEdit }) => {
  const { t } = useTranslation('developments');
  const s = useProfileSection({ development, read: nearbyRows, validate: validateNearby, payload: nearbyPayload, field: 'nearby' });
  const rows = s.value;
  const [asked, setAsked] = useState(false);
  const listed = rows.map((r) => r.kind).filter((k): k is NearbyKind => !!k);
  const suggest = useNearbySuggestions(s.baseline, listed, asked);
  const setRow = (i: number, patch: Partial<NearbyRow>) => s.change(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const err = (i: number, f: string) => s.errors[`nearby.${i}.${f}`];
  const full = rows.length >= PROFILE_LIMITS.nearby;

  return (
    <ProfileCard
      id="profile-nearby"
      title={t('profile.nearby.title', "What's nearby")}
      intro={t('profile.nearby.intro', 'Schools, shops, the centre, the beach… and how long it takes to get there. Shown next to the map on the residence page.')}
      canEdit={canEdit}
      dirty={s.dirty}
      saved={s.saved}
      saving={s.saving}
      formError={s.formError}
      onSave={() => void s.save()}
      onDiscard={s.discard}
    >
      <ListError error={s.errors.nearby} />
      {rows.map((r, i) => (
        <ProfileRow key={i} onRemove={() => s.change(rows.filter((_, j) => j !== i))} removeLabel={t('profile.remove', { n: i + 1, defaultValue: 'Remove line {{n}}' })}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_6rem_8rem]">
            <ProfileField id={`nb-${i}-kind`} label={t('profile.nearby.kind', 'Place')} error={err(i, 'kind')}>
              <select className={PROFILE_INPUT} value={r.kind} onChange={(e) => setRow(i, { kind: e.target.value as NearbyRow['kind'] })}>
                <option value="">{t('profile.choose', 'Choose…')}</option>
                {NEARBY_KINDS.map((k) => (
                  <option key={k} value={k}>{t(`profile.nearby.kinds.${k}`)}</option>
                ))}
              </select>
            </ProfileField>
            <ProfileField id={`nb-${i}-name`} label={r.kind === 'other' ? t('profile.nearby.nameRequired', 'Name') : t('profile.nearby.name', 'Name (optional)')} error={err(i, 'name')}>
              <input className={PROFILE_INPUT} value={r.name} maxLength={PROFILE_LIMITS.nearbyName} onChange={(e) => setRow(i, { name: e.target.value })} />
            </ProfileField>
            <ProfileField id={`nb-${i}-minutes`} label={t('profile.nearby.minutes', 'Minutes')} error={err(i, 'minutes')}>
              <input className={PROFILE_INPUT} inputMode="numeric" value={r.minutes} onChange={(e) => setRow(i, { minutes: e.target.value.replace(/[^\d]/g, '') })} />
            </ProfileField>
            <ProfileField id={`nb-${i}-mode`} label={t('profile.nearby.mode', 'By')} error={err(i, 'mode')}>
              <select className={PROFILE_INPUT} value={r.mode} onChange={(e) => setRow(i, { mode: e.target.value as NearbyRow['mode'] })}>
                {TRAVEL_MODES.map((m) => (
                  <option key={m} value={m}>{t(`profile.nearby.modes.${m}`)}</option>
                ))}
              </select>
            </ProfileField>
          </div>
        </ProfileRow>
      ))}
      <AddRowButton full={full} label={t('profile.nearby.add', 'Add a place')} onClick={() => s.change([...rows, EMPTY])} />
      {canEdit && !full && (
        <NearbySuggestions
          state={suggest}
          asked={asked}
          onAsk={() => setAsked(true)}
          onAdd={(place) => s.change([...rows, placeToRow(place)])}
        />
      )}
    </ProfileCard>
  );
};
