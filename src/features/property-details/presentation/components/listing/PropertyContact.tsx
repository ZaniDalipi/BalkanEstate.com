import React, { useCallback, useState } from 'react';
import type { Property } from '@/src/shared/types/models';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useAgency } from '@/src/features/agencies';
import { PropertyInquiryModal } from '@/src/features/inquiries';
import { ScheduleViewingModal } from '@/src/features/rental';
import { OpenHouseSection } from '@/src/features/open-houses';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { QuickActionsCard } from './contact/QuickActionsCard';
import { ContactSellerCard } from './contact/ContactSellerCard';
import { ListingAgencyCard } from './contact/ListingAgencyCard';
import { ListingCalculators } from './contact/ListingCalculators';

interface PropertyContactProps {
  property: Property;
  isCreatingConversation: boolean;
  onContactSeller: () => void;
}

/**
 * The listing's contact column (sticky beside the listing on desktop):
 * quick actions, the open house, the seller and the ways to reach them, the
 * agent's agency, and the calculators for a sale or a rental. Holds the
 * inquiry and viewing dialogs.
 */
export const PropertyContact: React.FC<PropertyContactProps> = ({ property, isCreatingConversation, onContactSeller }) => {
  const { state } = useAppContext();
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [showViewingModal, setShowViewingModal] = useState(false);
  const currentUser = state.currentUser;

  // The agency of an agent who belongs to one (its card and link).
  const agencyId = property.seller?.agencyId;
  const { agency: agencyData } = useAgency(agencyId);
  const handleVisitAgency = useCallback(() => {
    if (!agencyData) return;
    navigate(paths.agencyOf(agencyData), { state: { agency: agencyData } });
  }, [agencyData]);

  const openInquiry = () => setShowInquiryModal(true);
  // A viewing can be requested for every listing type (rent and buy).
  const handleScheduleVisit = () => setShowViewingModal(true);

  return (
    <div className="lg:sticky lg:top-20 space-y-3 lg:space-y-4">
      <QuickActionsCard property={property} onEmail={openInquiry} onScheduleVisit={handleScheduleVisit} />

      {/* Open house — only when the owner planned one; renders nothing otherwise */}
      {property.status !== 'sold' && (
        <OpenHouseSection
          property={property}
          viewer={{
            name: currentUser?.name || '',
            email: currentUser?.email || '',
            phone: currentUser?.phone || '',
            isSignedIn: !!currentUser,
          }}
          onRequestViewing={property.visitAvailability?.enabled ? handleScheduleVisit : undefined}
          onAskSeller={openInquiry}
        />
      )}

      <ContactSellerCard
        property={property}
        isCreatingConversation={isCreatingConversation}
        onContactSeller={onContactSeller}
        onEmail={openInquiry}
      />

      <PropertyInquiryModal
        property={property}
        isOpen={showInquiryModal}
        onClose={() => setShowInquiryModal(false)}
        defaultName={currentUser?.name || ''}
        defaultEmail={currentUser?.email || ''}
        defaultPhone={currentUser?.phone || ''}
      />

      <ScheduleViewingModal
        property={property}
        isOpen={showViewingModal}
        onClose={() => setShowViewingModal(false)}
      />

      {agencyId && agencyData && <ListingAgencyCard agency={agencyData} onVisit={handleVisitAgency} />}

      <ListingCalculators property={property} />

      {/* Animation styles */}
      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fade-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
};
