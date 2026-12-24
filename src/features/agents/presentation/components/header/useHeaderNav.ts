import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';

/** The site actions in the profile's top bar: account (or sign in), new listing (or sign up), subscribe. */
export function useHeaderNav() {
  const { state, dispatch } = useAppContext();
  const { isAuthenticated } = state;
  const openAuth = (view: 'login' | 'signup') => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view } });
  return {
    onAccount: () => (isAuthenticated ? navigate(paths.account()) : openAuth('login')),
    onNewListing: () => (isAuthenticated ? navigate(paths.createListing()) : openAuth('signup')),
    onSubscribe: () => navigate(paths.pricing()),
  };
}
