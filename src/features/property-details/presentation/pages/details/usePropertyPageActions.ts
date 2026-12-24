import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useToggleSavedHome } from '@/src/features/saved';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { buildMapFocusTarget, resolveMapDestination } from '@/shared/map/mapDestination';
import { paths } from '@/src/app/router/paths';
import { navigate, goBack } from '@/src/app/router/navigation';
import { updateSearchPageState } from '@/src/features/search';
import { conversationActions, openConversation } from '@/src/features/messaging';

/** Wait for the scroll to the map before opening the 360° tour. */
const TOUR_DELAY_MS = 500;

const scrollToMap = () =>
  document.getElementById('property-map-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

/** What the page's buttons do: back, save, contact, the map, the 3D tour and the account. */
export function usePropertyPageActions(property: Property) {
  const { t } = useTranslation('property');
  const { state, dispatch } = useAppContext();
  const toggleSavedHome = useToggleSavedHome();
  const { error } = useNotification();
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const askToSignIn = useCallback(() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } }), [dispatch]);

  // Step back through history when the app has an entry to step back to, so the visitor
  // returns wherever they came from; with nothing behind (a shared link), go to the list.
  const back = useCallback(() => {
    goBack(property.listingType === 'rent' ? paths.rentals() : paths.search());
  }, [property.listingType]);

  const toggleFavorite = async () => {
    if (!state.isAuthenticated && !state.user) {
      askToSignIn();
      return;
    }
    try {
      await toggleSavedHome(property);
    } catch {
      await error(t('property:errors.errorTitle', 'Error'), t('property:errors.saveFailed', 'Failed to save property. Please try again.'));
    }
  };

  const contactSeller = async () => {
    if (!state.isAuthenticated) {
      askToSignIn();
      return;
    }
    setIsCreatingConversation(true);
    try {
      const conversation = await openConversation(property.id);
      conversationActions.setActive(conversation.id);
      navigate(paths.inbox());
    } catch {
      await error(t('property:errors.errorTitle', 'Error'), t('property:errors.conversationFailed', 'Failed to start conversation. Please try again.'));
    } finally {
      setIsCreatingConversation(false);
    }
  };

  /**
   * "Full Map": the map that holds this listing (villas, rentals or buy). The focus target
   * is validated, so a listing with a bad coordinate opens the map without a fly-to
   * instead of flying to (0, 0). It is set before navigating: the map reads it on mount.
   */
  const openMap = useCallback(() => {
    const focusMapOnProperty = buildMapFocusTarget(property);
    if (focusMapOnProperty) updateSearchPageState({ focusMapOnProperty });
    navigate(resolveMapDestination(property).path);
  }, [property]);

  const open3DTour = () => {
    scrollToMap();
    if (property.virtualTour360Url) {
      setTimeout(() => window.open(property.virtualTour360Url, '_blank', 'noopener,noreferrer'), TOUR_DELAY_MS);
    }
  };

  const openAccount = useCallback(() => {
    if (state.isAuthenticated) navigate(paths.account());
    else dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
  }, [state.isAuthenticated, dispatch]);

  return { back, toggleFavorite, contactSeller, isCreatingConversation, openMap, open3DTour, view3DMap: scrollToMap, openAccount };
}

export type PropertyPageActions = ReturnType<typeof usePropertyPageActions>;
