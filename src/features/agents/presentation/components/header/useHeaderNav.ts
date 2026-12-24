import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { dialogActions } from '@/src/app/store/dialogsStore';

/** The site actions in the profile's top bar: account (or sign in), new listing (or sign up), subscribe. */
export function useHeaderNav() {
  const { state } = useAppContext();
  const { isAuthenticated } = state;
  const openAuth = (view: 'login' | 'signup') => dialogActions.openAuth(view);
  return {
    onAccount: () => (isAuthenticated ? navigate(paths.account()) : openAuth('login')),
    onNewListing: () => (isAuthenticated ? navigate(paths.createListing()) : openAuth('signup')),
    onSubscribe: () => navigate(paths.pricing()),
  };
}
