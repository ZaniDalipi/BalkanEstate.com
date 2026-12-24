import { createContext, useContext } from 'react';
import type { SiteSettingsForm } from '../../hooks/useSiteSettingsForm';

/** The site settings form, shared by the tabs and their fields. */
export const SiteSettingsFormContext = createContext<SiteSettingsForm | null>(null);

export function useSiteSettingsFormContext(): SiteSettingsForm {
  const form = useContext(SiteSettingsFormContext);
  if (!form) throw new Error('useSiteSettingsFormContext must be used inside SiteSettingsFormContext');
  return form;
}
