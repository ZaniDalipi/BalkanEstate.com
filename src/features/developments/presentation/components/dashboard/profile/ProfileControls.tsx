import React from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { cn } from '@/src/shared/utils/cn';

export const PROFILE_INPUT =
  'block w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:bg-slate-50 aria-[invalid=true]:border-red-500';

interface ProfileFieldProps {
  id: string;
  label: string;
  error?: string;
  className?: string;
  children: React.ReactElement<Record<string, unknown>>;
}

/** A labelled input with its refusal under it, announced and linked by aria-describedby. */
export const ProfileField: React.FC<ProfileFieldProps> = ({ id, label, error, className, children }) => (
  <div className={className}>
    <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">{label}</label>
    {React.cloneElement(children, { id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined })}
    {error && <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);

/** One editable row: its fields, and a remove button named after the row. */
export const ProfileRow: React.FC<{ onRemove: () => void; removeLabel: string; className?: string; children: React.ReactNode }> = ({ onRemove, removeLabel, className, children }) => (
  <div className={cn('flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3', className)}>
    <div className="min-w-0 flex-1">{children}</div>
    <button
      type="button"
      onClick={onRemove}
      aria-label={removeLabel}
      className="mt-5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
    </button>
  </div>
);

/** "Add …" under a list; hidden once the list is full. */
export const AddRowButton: React.FC<{ onClick: () => void; label: string; full: boolean }> = ({ onClick, label, full }) => {
  const { t } = useTranslation('developments');
  if (full) return <p className="text-xs text-slate-500">{t('profile.full', 'This list is full.')}</p>;
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <Plus className="h-4 w-4" aria-hidden="true" />
      {label}
    </button>
  );
};

/** A refusal about the whole list (too many rows, a total that isn't 100%). */
export const ListError: React.FC<{ error?: string }> = ({ error }) =>
  error ? <p role="alert" className="text-sm text-red-600">{error}</p> : null;
