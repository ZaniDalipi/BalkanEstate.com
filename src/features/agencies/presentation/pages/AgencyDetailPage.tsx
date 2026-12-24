import React from 'react';
import Footer from '@/src/shared/components/layout/Footer';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail } from '../../domain/agencyTypes';
import { useAgencyDetailPage } from '../hooks/detail/useAgencyDetailPage';
import AgencySeo from '../components/detail/AgencySeo';
import AgencyPageDialogs from '../components/detail/AgencyPageDialogs';
import AgencyHero from '../components/detail/hero/AgencyHero';
import AgencySalesCard from '../components/detail/about/AgencySalesCard';
import AgencyAboutSection from '../components/detail/about/AgencyAboutSection';
import AgencyMembershipPanel from '../components/detail/about/AgencyMembershipPanel';
import AgencyFeaturedSection from '../components/detail/about/AgencyFeaturedSection';
import AgencyTeamSection from '../components/detail/team/AgencyTeamSection';
import AgencyPropertiesMap from '../components/detail/properties/AgencyPropertiesMap';
import AgencyServiceAreaMap from '../components/detail/properties/AgencyServiceAreaMap';
import AgencyPropertiesSection from '../components/detail/properties/AgencyPropertiesSection';

interface AgencyDetailPageProps {
  /** The agency the route resolved; the page loads it again with its members and listings. */
  agency: AgencyDetail;
}

/** An agency's public page, with the tools its owner, admins and members get on it. */
const AgencyDetailPage: React.FC<AgencyDetailPageProps> = ({ agency: initial }) => {
  const p = useAgencyDetailPage(initial);
  const { agency, page, perms } = p;
  const listingsCount = page.properties.length;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white overflow-x-hidden">
      <AgencySeo agency={agency} slug={initial.slug} />
      <AgencyHero
        agency={agency}
        slug={initial.slug || ''}
        isOwner={perms.isOwner}
        isAdmin={perms.isAdmin}
        reposition={p.reposition}
        uploading={p.upload.uploading}
        onUploadLogo={p.upload.uploadLogo}
        onUploadCover={p.upload.uploadCover}
        onSelectGradient={p.customize.selectGradient}
        listingsCount={listingsCount}
        favourite={p.favourite}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-10 pb-16">
        {p.upload.uploadError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-6 flex items-center gap-3" role="alert">
            <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
            <p className="text-sm font-medium">{p.upload.uploadError}</p>
          </div>
        )}
        {p.byStatus.sold.length > 0 && <AgencySalesCard stats={p.sales} country={agency.country} />}

        <AgencyAboutSection
          agency={agency}
          achievements={p.achievements.achievements}
          listingsCount={listingsCount}
          membersCount={page.members.length}
          showAdminStats={perms.canSeeAdminInfo}
        >
          <AgencyMembershipPanel
            agency={agency}
            promotionCoupons={p.promotionCoupons}
            perms={perms}
            pendingJoinRequests={p.joinRequests.pending}
            onEdit={p.editForm.open}
            onOpenJoinRequests={p.joinRequests.open}
            onRequestToJoin={p.invitation.open}
            onGenerateInvitationCode={p.customize.generateInvitationCode}
          />
        </AgencyAboutSection>

        {perms.isOwner && <AgencyFeaturedSection agencyId={agency._id} refreshKey={p.featured.key} onUpgrade={p.featured.open} />}

        <AgencyTeamSection
          agency={agency}
          members={page.members}
          ownerId={perms.ownerId}
          loading={page.loading}
          viewer={p.viewer}
          viewerIsOwner={perms.isOwner}
          removingId={p.members.removingId}
          isLeaving={p.members.isLeaving}
          onToggleAdmin={p.members.toggleAdmin}
          onRemove={p.members.remove}
          onLeave={p.members.leave}
        />

        {p.located.length > 0 && (
          <AgencyPropertiesMap
            located={p.located}
            agencyPosition={agency}
            activeCount={p.byStatus.active.length}
            soldCount={p.byStatus.sold.length}
          />
        )}
        {p.showServiceArea && <AgencyServiceAreaMap agency={agency} lat={agency.lat as number} lng={agency.lng as number} />}
        <AgencyPropertiesSection byStatus={p.byStatus} total={listingsCount} loading={page.loading} />
      </div>

      <AgencyPageDialogs
        agencyId={initial._id}
        agencyName={initial.name}
        joinRequests={{ isOpen: p.joinRequests.isOpen, onClose: p.joinRequests.close }}
        invitation={{ isOpen: p.invitation.isOpen, onClose: p.invitation.close, onSubmit: p.joinByCode, hasProSubscription: perms.hasProSubscription }}
        featured={{ isOpen: p.featured.isOpen, onClose: p.featured.close, onSuccess: p.featured.onSuccess }}
        edit={p.editForm.isOpen ? {
          form: p.editForm.form,
          setForm: p.editForm.setForm,
          onClose: p.editForm.close,
          onSave: p.editForm.save,
          achievements: p.achievements.achievements,
          canEditAchievements: perms.isOwner || perms.isAdmin,
          onAddAchievement: p.achievements.add,
          onEditAchievement: p.achievements.edit,
          onDeleteAchievement: p.achievements.remove,
        } : null}
      />
      <Footer />
    </div>
  );
};

export default AgencyDetailPage;
