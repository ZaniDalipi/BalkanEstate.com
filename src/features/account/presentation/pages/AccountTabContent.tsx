import React, { lazy, Suspense } from 'react';
import type { User } from '@/src/shared/types/models';
import { NotificationSettingsSection } from '@/src/features/notifications';
import { SELLER_RENDERED_TABS, type AccountTab } from '../../domain/accountTabs';
import ProfileSettings from '../profile/ProfileSettings';
import SecuritySettings from '../security/SecuritySettings';
import ProfileStatistics from '../stats/ProfileStatistics';

const SubscriptionManagement = lazy(() => import('@/src/features/subscription/SubscriptionManagement.lazy'));
const MyListings = lazy(() => import('@/src/features/seller/MyListings.lazy'));
const MyPromotions = lazy(() => import('@/src/features/promotions/MyPromotions.lazy'));
const MyMeasurements = lazy(() => import('@/src/features/map/MyMeasurements.lazy'));
const ViewingRequestsTab = lazy(() => import('@/src/features/open-houses/ViewingRequestsTab.lazy'));
const MyBusinessListings = lazy(() => import('@/src/features/business-directory/MyBusinessListings.lazy'));
const MyListingFeeds = lazy(() => import('@/src/features/listing-sources/MyListingFeeds.lazy'));
const ImportReviewQueue = lazy(() => import('@/src/features/listing-sources/ImportReviewQueue.lazy'));
const DevelopmentsDashboardPage = lazy(() => import('@/src/features/developments/DevelopmentsDashboardPage.page'));

const Spinner = () => (
  <div className="flex justify-center py-12">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
  </div>
);

interface Props {
  tab: AccountTab;
  user: User;
  sellerTabs: boolean;
  onLogout: () => void;
  logoutAllDevices: () => Promise<void>;
}

/** What the open tab shows; the seller tabs show nothing to others while they are sent to the profile. */
const TabBody: React.FC<Props> = ({ tab, user, onLogout, logoutAllDevices }) => {
  switch (tab) {
    case 'listings': return <MyListings sellerId={user.id} />;
    case 'developments': return <DevelopmentsDashboardPage embedded />;
    case 'promotions': return <MyPromotions />;
    case 'profile': return <ProfileSettings user={user} onLogout={onLogout} />;
    case 'performance': return <ProfileStatistics user={user} />;
    case 'subscription': return <SubscriptionManagement userId={user.id} />;
    case 'measurements': return <MyMeasurements userId={user.id} />;
    case 'viewings': return <ViewingRequestsTab />;
    case 'security': return <SecuritySettings logoutAllDevices={logoutAllDevices} />;
    case 'notifications': return <NotificationSettingsSection />;
    case 'businesses': return <MyBusinessListings />;
    case 'feeds': return <MyListingFeeds />;
    case 'importReview': return <ImportReviewQueue />;
    default: return null;
  }
};

const AccountTabContent: React.FC<Props> = (props) => {
  if (!props.sellerTabs && SELLER_RENDERED_TABS.includes(props.tab)) return null;
  return <Suspense fallback={<Spinner />}><TabBody {...props} /></Suspense>;
};

export default AccountTabContent;
