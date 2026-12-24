// The listing page: a composition of its sections. Real-time updates (price, status) come
// through useLiveProperty; each section and dialog lives in ./details.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Property } from '@/src/shared/types';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useSavedHomes } from '@/src/features/saved';
import { PropertyGallery, PropertyMapLink } from '@/src/features/property-details/presentation/components/listing';
import { ScheduleViewingModal } from '@/src/features/rental';
import { AdSlot } from '@/src/features/promo';
import Footer from '@/src/shared/components/layout/Footer';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import PropertySectionNav from '../components/PropertySectionNav';
import { useLiveProperty } from './details/useLiveProperty';
import { usePropertyGallery } from './details/usePropertyGallery';
import { useFloorPlan } from './details/useFloorPlan';
import { useRentalStatus } from './details/useRentalStatus';
import { useSellerPreview } from './details/useSellerPreview';
import { useShareProperty } from './details/useShareProperty';
import { usePropertyPageActions } from './details/usePropertyPageActions';
import PropertySeoTags from './details/PropertySeoTags';
import PropertyPageModals from './details/PropertyPageModals';
import RentalStatusModals from './details/RentalStatusModals';
import LinkCopiedToast from './details/LinkCopiedToast';
import StatusBanners from './details/StatusBanners';
import PropertyPageHeader from './details/PropertyPageHeader';
import OwnerActions from './details/OwnerActions';
import PropertyMainContent from './details/PropertyMainContent';
import ReportListingLine from './details/ReportListingLine';
import PropertyLowerContent from './details/PropertyLowerContent';
import StickyContactBar from './details/StickyContactBar';
import AgentPreviewSheet from './details/AgentPreviewSheet';
import PageAnimationStyles from './details/PageAnimationStyles';

const hasCoordinates = (p: Property) => p.lat != null && p.lng != null && !isNaN(p.lat) && !isNaN(p.lng);

const PropertyDetailsPage: React.FC<{ property: Property }> = ({ property: cachedProperty }) => {
  const { state } = useAppContext();
  const property = useLiveProperty(cachedProperty);
  const savedHomes = useSavedHomes();
  const gallery = usePropertyGallery(property);
  const floorPlan = useFloorPlan(property, gallery);
  const rental = useRentalStatus(property);
  const seller = useSellerPreview(property);
  const actions = usePropertyPageActions(property);
  const slug = generatePropertySlug(property);
  const { copied, share } = useShareProperty(property, slug);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isPromotionOpen, setIsPromotionOpen] = useState(false);
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [property.id]);

  const currentUser = state.currentUser;
  // The owner is the seller, a private seller or an agent alike.
  const isOwner = useMemo(() => {
    if (!currentUser) return false;
    return !!property.sellerId && String(property.sellerId) === String(currentUser.id || currentUser._id);
  }, [currentUser, property.sellerId]);
  const isFavorited = savedHomes.some((p) => p.id === property.id);
  const showContactBar = !isOwner && property.status !== 'sold';
  const showAds = !property.source;
  const openFloorPlan = floorPlan.open;

  return (
    // No `animate-fade-in`: the page arrives through the app's shared ViewTransition, and a
    // second opacity animation inside it makes the entrance stutter.
    <div ref={scrollContainerRef} data-scroll-container className="bg-neutral-50 h-full overflow-y-auto overflow-x-hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)', overscrollBehaviorY: 'contain', WebkitOverflowScrolling: 'touch' }}>
      <PropertySeoTags property={property} slug={slug} images={gallery.allImages.map(img => img.url).filter(Boolean)} />

      <PropertyPageModals
        property={property}
        gallery={gallery}
        floorPlan={floorPlan}
        isEditorOpen={isEditorOpen}
        onCloseEditor={() => setIsEditorOpen(false)}
        isPromotionOpen={isPromotionOpen}
        onClosePromotion={() => setIsPromotionOpen(false)}
      />
      <RentalStatusModals rental={rental} />
      {copied && <LinkCopiedToast />}
      <StatusBanners property={property} localStatus={rental.localStatus} />

      <PropertyPageHeader
        property={property}
        currentUser={currentUser}
        isFavorited={isFavorited}
        ownerActions={isOwner && (
          <OwnerActions
            property={property}
            localStatus={rental.localStatus}
            onPromote={() => setIsPromotionOpen(true)}
            onMarkRented={rental.openRentedModal}
            onMarkAvailable={rental.openAvailableConfirm}
          />
        )}
        onBack={actions.back}
        onShare={share}
        onFavorite={actions.toggleFavorite}
        onAccount={actions.openAccount}
      />

      {/* Section navigation: a vertical rail on desktop, a thumb rail on phones and tablets.
          Mounted at the page root, outside the backdrop-blurred header. */}
      <PropertySectionNav variant="rail" />
      <PropertySectionNav variant="thumb" />

      {/* Full-bleed gallery, outside the main container */}
      <div className="animate-slide-up w-full" style={{ animationDelay: '0ms' }}>
        <PropertyGallery
          property={property}
          onOpenEditor={() => setIsEditorOpen(true)}
          onOpenViewer={gallery.openViewer}
          onNavigateTo3DTour={actions.open3DTour}
          onOpenFloorPlan={floorPlan.hasPlan ? openFloorPlan : undefined}
          onView3DMap={hasCoordinates(property) ? actions.view3DMap : undefined}
          activeCategory={gallery.activeCategory}
          currentImageIndex={gallery.currentImageIndex}
          onCategoryChange={gallery.selectCategory}
          onImageIndexChange={gallery.setCurrentImageIndex}
          isFavorited={isFavorited}
          onFavoriteClick={actions.toggleFavorite}
        />
      </div>

      <PropertyMainContent
        property={property}
        isCreatingConversation={actions.isCreatingConversation}
        onContactSeller={actions.contactSeller}
        onOpenFloorPlan={() => openFloorPlan()}
      />
      <ReportListingLine slug={slug} />
      {showAds && <AdSlot page="property-details" placement="in-content" className="w-full px-3 sm:px-4 lg:px-6 my-6 sm:my-8" showPlaceholder />}

      {/* Full-width 3D map band, right after the description; id and data-section are what
          the section nav and the gallery's "3D map" button scroll to. */}
      <div id="property-map-section" data-section="map" className="scroll-mt-24 animate-slide-up w-full px-3 sm:px-4 lg:px-6 my-6 sm:my-8" style={{ animationDelay: '130ms' }}>
        <PropertyMapLink property={property} onNavigateToMap={actions.openMap} fullBleed />
      </div>

      <PropertyLowerContent property={property} isOwner={isOwner} showAds={showAds} />

      {showContactBar && <StickyContactBar property={property} seller={seller} onSchedule={() => setIsScheduleOpen(true)} />}
      <ScheduleViewingModal property={property} isOpen={isScheduleOpen} onClose={() => setIsScheduleOpen(false)} />
      {seller.open && seller.isAgent && <AgentPreviewSheet property={property} seller={seller} />}

      <PageAnimationStyles />
      {/* Room for the contact bar above the footer on phones */}
      {showContactBar && <div className="h-20 lg:hidden" />}
      <Footer />
    </div>
  );
};

export default PropertyDetailsPage;
