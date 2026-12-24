import { useEffect, useMemo, useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useTrackView } from '@/src/features/analytics';
import { getAgencyPermissions, type AgencyViewer } from '../../../domain/agencyPermissions';
import { hasMapPosition, salesStats, splitByStatus, withCoordinates } from '../../../domain/agencyStats';
import type { AgencyDetail } from '../../../domain/agencyTypes';
import { userAfterLeavingAgency } from '../../../domain/leaveAgency';
import { useAgencyAchievements } from './useAgencyAchievements';
import { useAgencyCoupons } from './useAgencyCoupons';
import { useAgencyCustomize } from './useAgencyCustomize';
import { useAgencyEditForm } from './useAgencyEditForm';
import { useAgencyFavourite } from './useAgencyFavourite';
import { useAgencyGeocode } from './useAgencyGeocode';
import { useAgencyImageUpload } from './useAgencyImageUpload';
import { removeMemberLocally, useAgencyMemberActions } from './useAgencyMemberActions';
import { useAgencyPageData } from './useAgencyPageData';
import { useAgencyRealtime } from './useAgencyRealtime';
import { useImageReposition } from './useImageReposition';
import { useJoinByCode } from './useJoinByCode';
import { useJoinRequestsBadge } from './useJoinRequestsBadge';
import { dialogActions } from '@/src/app/store/dialogsStore';

/**
 * Everything the agency page shows and does, from the agency it was opened
 * with: the loaded agency, what the viewer may do, the listings by status, and
 * the actions (each in its own hook).
 */
export const useAgencyDetailPage = (initial: AgencyDetail) => {
  const { state, dispatch } = useAppContext();
  const { currentUser, isAuthenticated } = state;
  const id = initial._id;

  useTrackView({ entityType: 'agency', entityId: id || initial.id, enabled: !!(id || initial.id) });
  useEffect(() => { window.scrollTo(0, 0); }, [id]);

  const page = useAgencyPageData(initial);
  const { patch, refresh } = page;
  const position = useAgencyGeocode(page.agency);
  const agency = useMemo(() => (position ? { ...page.agency, ...position } : page.agency), [page.agency, position]);
  const viewer = currentUser as AgencyViewer | null;
  const perms = getAgencyPermissions(agency, page.members, viewer, isAuthenticated);

  const byStatus = useMemo(() => splitByStatus(page.properties), [page.properties]);
  const located = useMemo(() => withCoordinates(page.properties), [page.properties]);
  const sales = useMemo(() => salesStats(agency.salesStats, byStatus.sold, Date.now()), [agency.salesStats, byStatus.sold]);

  const promotionCoupons = useAgencyCoupons(agency, perms.loadsCoupons);
  const achievements = useAgencyAchievements(agency);
  const favourite = useAgencyFavourite(id, isAuthenticated);
  const upload = useAgencyImageUpload(agency, patch, { logo: perms.isOwner, cover: perms.isAdmin });
  const reposition = useImageReposition(agency, patch);
  const editForm = useAgencyEditForm(agency, patch);
  const customize = useAgencyCustomize(agency, patch, perms.isAdmin);
  const joinRequests = useJoinRequestsBadge(id);
  const members = useAgencyMemberActions({
    agency, perms, patch, refresh,
    onLeft: result => {
      if (currentUser) dispatch({ type: 'UPDATE_USER', payload: userAfterLeavingAgency(currentUser, result, 'Independent Agent') });
    },
  });

  const [invitationOpen, setInvitationOpen] = useState(false);
  const joinByCode = useJoinByCode(agency, { onAccepted: () => setInvitationOpen(false), onJoined: refresh });

  const [featuredOpen, setFeaturedOpen] = useState(false);
  const [featuredKey, setFeaturedKey] = useState(0);

  useAgencyRealtime(id, {
    onMemberRemoved: (memberId, totalAgents) => {
      patch(a => removeMemberLocally(a, memberId, totalAgents));
      void refresh();
    },
    onMemberAdded: () => void refresh(),
    onJoinRequest: () => joinRequests.onNewRequest(perms.isOwner || perms.isAdmin),
  });

  const toggleFavourite = () => {
    if (!isAuthenticated) dialogActions.openAuth();
    else void favourite.toggle();
  };

  return {
    agency, page, perms, viewer, byStatus, located, sales, promotionCoupons, achievements, upload, reposition,
    editForm, customize, joinRequests, members, joinByCode,
    favourite: { isFavourited: favourite.isFavourited, isToggling: favourite.isToggling, onToggle: toggleFavourite },
    invitation: {
      isOpen: invitationOpen,
      open: () => { if (perms.canRequestToJoin) setInvitationOpen(true); },
      close: () => setInvitationOpen(false),
    },
    featured: {
      isOpen: featuredOpen,
      key: featuredKey,
      open: () => setFeaturedOpen(true),
      close: () => setFeaturedOpen(false),
      // The plan changed: load the agency (featured flag) and the plan card again.
      onSuccess: () => { void refresh(); setFeaturedKey(k => k + 1); },
    },
    showServiceArea: hasMapPosition(agency.lat, agency.lng),
  };
};
