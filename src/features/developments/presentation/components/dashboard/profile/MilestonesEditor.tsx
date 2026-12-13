import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Development } from '../../../../domain/types';
import { residencePhotos } from '../../../../domain/residencePhotos';
import { PROFILE_LIMITS, validateMilestones, type MilestoneRow } from '../../../../domain/validation/residenceProfileValidation';
import { ProfileCard } from './ProfileCard';
import { AddRowButton, ListError, PROFILE_INPUT, ProfileField, ProfileRow } from './ProfileControls';
import { milestonePayload, milestoneRows } from './profileRows';
import { MilestonePhotoPicker } from './MilestonePhotoPicker';
import { useProfileSection } from './useProfileSection';

const EMPTY: MilestoneRow = { title: '', date: '', done: false, note: '', photoUrl: '' };

/** "Construction timeline": dated milestones, done or planned, each with an optional photo of the residence. */
export const MilestonesEditor: React.FC<{ development: Development; canEdit: boolean }> = ({ development, canEdit }) => {
  const { t } = useTranslation('developments');
  const s = useProfileSection({ development, read: milestoneRows, validate: validateMilestones, payload: milestonePayload, field: 'milestones' });
  const rows = s.value;
  const photos = residencePhotos(s.baseline);
  const setRow = (i: number, patch: Partial<MilestoneRow>) => s.change(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const err = (i: number, f: string) => s.errors[`milestones.${i}.${f}`];

  return (
    <ProfileCard
      id="profile-milestones"
      title={t('profile.milestones.title', 'Construction timeline')}
      intro={t('profile.milestones.intro', 'What is done and what comes next, month by month. Add a photo from the residence gallery to show the progress.')}
      canEdit={canEdit}
      dirty={s.dirty}
      saved={s.saved}
      saving={s.saving}
      formError={s.formError}
      onSave={() => void s.save()}
      onDiscard={s.discard}
    >
      <ListError error={s.errors.milestones} />
      {rows.map((r, i) => (
        <ProfileRow key={i} onRemove={() => s.change(rows.filter((_, j) => j !== i))} removeLabel={t('profile.remove', { n: i + 1, defaultValue: 'Remove line {{n}}' })}>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_10rem]">
            <ProfileField id={`ms-${i}-title`} label={t('profile.milestones.name', 'Milestone')} error={err(i, 'title')}>
              <input className={PROFILE_INPUT} value={r.title} maxLength={PROFILE_LIMITS.milestoneTitle} placeholder={t('profile.milestones.placeholder', 'e.g. Foundations finished')} onChange={(e) => setRow(i, { title: e.target.value })} />
            </ProfileField>
            <ProfileField id={`ms-${i}-date`} label={t('profile.milestones.month', 'Month')} error={err(i, 'date')}>
              <input className={PROFILE_INPUT} type="month" value={r.date} onChange={(e) => setRow(i, { date: e.target.value })} />
            </ProfileField>
          </div>
          <ProfileField id={`ms-${i}-note`} label={t('profile.milestones.note', 'Note (optional)')} error={err(i, 'note')} className="mt-3">
            <input className={PROFILE_INPUT} value={r.note} maxLength={PROFILE_LIMITS.milestoneNote} onChange={(e) => setRow(i, { note: e.target.value })} />
          </ProfileField>
          <div className="mt-3 flex flex-wrap items-center gap-4">
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 text-sm text-slate-800">
              <input type="checkbox" className="h-5 w-5 accent-[#0252CD]" checked={r.done} onChange={(e) => setRow(i, { done: e.target.checked })} />
              {t('profile.milestones.done', 'Done')}
            </label>
            <MilestonePhotoPicker photos={photos} value={r.photoUrl} onChange={(photoUrl) => setRow(i, { photoUrl })} error={err(i, 'photoUrl')} index={i} />
          </div>
        </ProfileRow>
      ))}
      <AddRowButton full={rows.length >= PROFILE_LIMITS.milestones} label={t('profile.milestones.add', 'Add a milestone')} onClick={() => s.change([...rows, EMPTY])} />
    </ProfileCard>
  );
};
