import React from 'react';
import AgencyJoinRequestsModal from '../AgencyJoinRequestsModal';
import InvitationCodeModal from '../InvitationCodeModal';
import FeaturedSubscriptionDialog from '../featured/FeaturedSubscriptionDialog';
import AgencyEditModal from './edit/AgencyEditModal';

interface AgencyPageDialogsProps {
  agencyId: string;
  agencyName: string;
  joinRequests: { isOpen: boolean; onClose: () => void };
  invitation: { isOpen: boolean; onClose: () => void; onSubmit: (code: string) => Promise<void>; hasProSubscription: boolean };
  featured: { isOpen: boolean; onClose: () => void; onSuccess: () => void };
  /** The edit dialog's props while it is open. */
  edit: React.ComponentProps<typeof AgencyEditModal> | null;
}

/** The agency page's dialogs: join requests, joining with a code, the featured plan, editing. */
const AgencyPageDialogs: React.FC<AgencyPageDialogsProps> = ({ agencyId, agencyName, joinRequests, invitation, featured, edit }) => (
  <>
    <AgencyJoinRequestsModal isOpen={joinRequests.isOpen} onClose={joinRequests.onClose} agencyId={agencyId} agencyName={agencyName} />
    <InvitationCodeModal
      isOpen={invitation.isOpen}
      onClose={invitation.onClose}
      onSubmit={invitation.onSubmit}
      agencyName={agencyName}
      hasProSubscription={invitation.hasProSubscription}
    />
    <FeaturedSubscriptionDialog isOpen={featured.isOpen} onClose={featured.onClose} agencyId={agencyId} onSuccess={featured.onSuccess} />
    {edit && <AgencyEditModal {...edit} />}
  </>
);

export default AgencyPageDialogs;
