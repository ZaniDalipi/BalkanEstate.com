import { useCallback, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { redirectsToProfile, slugOfTab, tabFromSlug, type AccountTab } from '../../domain/accountTabs';

/** The tab is the URL's (/account/:tab); a seller-only tab sends anyone else to the profile, in place. */
export function useAccountTab(signedIn: boolean, sellerTabs: boolean) {
  const tab = tabFromSlug(useParams().tab);
  const openTab = useCallback((next: AccountTab, options?: { replace?: boolean }) => {
    navigate(paths.account(slugOfTab(next)), options);
  }, []);

  useEffect(() => {
    if (signedIn && redirectsToProfile(tab, sellerTabs)) openTab('profile', { replace: true });
  }, [signedIn, tab, sellerTabs, openTab]);

  return { tab, openTab };
}
