import React from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/src/features/developments/presentation/components/ui/button';

interface ProfileCardProps {
  id: string;
  title: string;
  intro: string;
  canEdit: boolean;
  dirty: boolean;
  saved: boolean;
  saving: boolean;
  /** A refusal that belongs to no single field. */
  formError: string | null;
  onSave: () => void;
  onDiscard: () => void;
  children: React.ReactNode;
}

/** The frame of one residence-profile editor: title, intro, rows, and its own Save / Discard. */
export const ProfileCard: React.FC<ProfileCardProps> = ({ id, title, intro, canEdit, dirty, saved, saving, formError, onSave, onDiscard, children }) => {
  const { t } = useTranslation('developments');
  return (
    <section aria-labelledby={`${id}-heading`} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <h2 id={`${id}-heading`} className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mb-4 mt-1 text-sm text-slate-600">{intro}</p>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <fieldset disabled={!canEdit || saving} className="space-y-3">
          {children}
        </fieldset>
        {formError && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
        )}
        {canEdit && (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <span role="status" className="mr-auto text-sm text-slate-600">
              {dirty ? t('details.unsaved', 'You have unsaved changes.') : saved ? t('profile.saved', 'Saved. Buyers see it on the project page.') : null}
            </span>
            <Button type="button" variant="ghost" disabled={!dirty || saving} onClick={onDiscard}>
              {t('details.discard', 'Discard')}
            </Button>
            <Button type="submit" disabled={!dirty || saving}>
              {saving ? t('details.saving', 'Saving…') : t('profile.save', 'Save')}
            </Button>
          </div>
        )}
      </form>
    </section>
  );
};
