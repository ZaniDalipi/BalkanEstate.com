import { useTranslation } from 'react-i18next';

/**
 * The agency page's translate function. Every part of the page uses the same
 * namespaces (agency details first, then nav and common), so a key resolves
 * the same way wherever it is rendered.
 */
export const useAgencyT = () => useTranslation(['agencyDetails', 'nav', 'common']).t;
