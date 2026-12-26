import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PlusIcon } from '@/constants';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useAchievements } from '../hooks/useAchievements';
import type { Achievement, AchievementOwner } from '../types';
import AchievementCard from './AchievementCard';
import AchievementDialog from './AchievementDialog';

interface Props {
  owner: AchievementOwner;
  /** Shows the buttons to add, change and remove. The server decides again who may. */
  canEdit?: boolean;
  className?: string;
}
const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,150px),1fr))] gap-3 sm:gap-4';

/** Awards and certificates of an agency or an agent. For visitors there is nothing to see while there are none. */
const AchievementsSection: React.FC<Props> = ({ owner, canEdit = false, className = '' }) => {
  const { t } = useTranslation(['common']);
  const { confirm } = useConfirmation();
  const { achievements, isLoading, isError, retry, save, remove } = useAchievements(owner);
  const [open, setOpen] = useState<{ achievement?: Achievement } | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean }>();
  if (!canEdit && achievements.length === 0) return null;

  const newestFirst = [...achievements].sort((a, b) => b.dateReceived.localeCompare(a.dateReceived));
  const askThenRemove = async (achievement: Achievement) => {
    const sure = await confirm({
      type: 'danger',
      title: t('common:achievements.removeTitle', 'Remove this achievement?'),
      message: t('common:achievements.removeMessage', '"{{title}}" and its certificate will no longer be shown. This cannot be undone.', { title: achievement.title }),
      confirmLabel: t('common:delete', 'Delete'),
      cancelLabel: t('common:cancel', 'Cancel'),
    });
    if (!sure) return;
    setNote(undefined);
    remove.mutate(achievement.id, {
      onSuccess: () => setNote({ text: t('common:achievements.removed', 'Removed.') }),
      onError: () => setNote({ bad: true, text: t('common:achievements.removeFailed', 'It was not removed. Check your connection and try again.') }),
    });
  };

  return (
    <section className={className} aria-label={t('common:achievements.title', 'Achievements & Awards')}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-[999_1_200px]">
          <h3 className="text-base font-bold text-neutral-900 sm:text-lg">{t('common:achievements.title', 'Achievements & Awards')}</h3>
          <p className="text-sm text-neutral-500">{t('common:achievements.subtitle', 'Professional recognitions and certifications')}</p>
        </div>
        {canEdit && !isError && (
          <button type="button" onClick={() => { setNote(undefined); setOpen({}); }} disabled={isLoading} className="flex min-h-[44px] flex-auto items-center justify-center gap-2 rounded-xl border border-amber-300 bg-white px-4 text-sm font-semibold text-amber-800 transition-colors hover:bg-amber-50 disabled:opacity-50">
            <PlusIcon className="h-5 w-5" />{t('common:achievements.add', 'Add Achievement')}
          </button>
        )}
      </div>
      {note && <p role={note.bad ? 'alert' : 'status'} className={`mb-4 rounded-xl px-3 py-2 text-sm ${note.bad ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'}`}>{note.text}</p>}
      {isLoading ? (
        <div role="status" aria-label={t('common:loading', 'Loading...')} className={GRID}>{[1, 2, 3].map((n) => <div key={n} className="h-44 animate-shimmer rounded-2xl bg-neutral-200" />)}</div>
      ) : isError ? (
        <div role="alert" className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
          <p>{t('common:achievements.loadFailed', 'The achievements could not be loaded.')}</p>
          <button type="button" onClick={retry} className="min-h-[44px] font-semibold underline">{t('common:tryAgain', 'Try Again')}</button>
        </div>
      ) : newestFirst.length > 0 ? (
        <ul className={GRID}>
          {newestFirst.map((achievement) => (
            <AchievementCard key={achievement.id} owner={owner} achievement={achievement} deleting={remove.isPending && remove.variables === achievement.id}
              onEdit={canEdit ? () => { setNote(undefined); setOpen({ achievement }); } : undefined} onDelete={canEdit ? () => void askThenRemove(achievement) : undefined} />
          ))}
        </ul>
      ) : <p className="rounded-2xl bg-neutral-50 p-6 text-center text-sm text-neutral-600">{t('common:achievements.emptyOwner', 'Showcase your achievements and certifications to build trust with clients.')}</p>}
      {open && (
        <AchievementDialog owner={owner} achievement={open.achievement} onClose={() => setOpen(null)}
          onSave={async (input, file) => {
            await save.mutateAsync({ input, file, id: open.achievement?.id });
            setNote({ text: t('common:achievements.saved', 'Saved. Visitors see it on the page now.') });
          }} />
      )}
    </section>
  );
};

export default AchievementsSection;
