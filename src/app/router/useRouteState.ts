import { useLocation } from 'react-router-dom';
import type { Agency, ImportDraftToPublish, Property } from '@/types';

/** Navigation state a page may be handed by the link that opened it. */
export interface RouteState {
  property?: Property;
  agency?: Agency;
  importDraft?: ImportDraftToPublish;
}

export function useRouteState(): RouteState {
  const { state } = useLocation();
  return (state && typeof state === 'object' ? state : {}) as RouteState;
}
