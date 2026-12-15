import type { SoftIconName } from '@/src/shared/illustrations';

export const BALKAN_LANGUAGES = [
  'English', 'Serbian', 'Croatian', 'Slovenian', 'Bosnian', 'Macedonian',
  'Albanian', 'Montenegrin', 'Bulgarian', 'Romanian', 'Greek', 'Turkish',
  'Hungarian', 'German', 'Italian', 'French', 'Russian', 'Spanish',
];

/** The dialog's steps (the label is the English default and names the translation key). */
export const DIALOG_STEPS: ReadonlyArray<{ id: number; label: string; icon: SoftIconName }> = [
  { id: 1, label: 'Agency Info', icon: 'building' },
  { id: 2, label: 'Location', icon: 'pin' },
  { id: 3, label: 'Contact', icon: 'phone' },
  { id: 4, label: 'Professional', icon: 'gradCap' },
  { id: 5, label: 'Online', icon: 'globe' },
];
