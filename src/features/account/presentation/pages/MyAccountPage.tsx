import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import Footer from '@/components/shared/Footer';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SEO } from '@/src/components/seo';
import { usePendingImportCount } from '@/src/features/listing-sources';
import { hasSellerTabs } from '../../domain/accountTabs';
import AccountNav from './AccountNav';
import AccountTabContent from './AccountTabContent';
import SidebarProfile from './SidebarProfile';
import SignedOutCard from './SignedOutCard';
import { useAccountTab } from './useAccountTab';
import { useSignInPrompt } from './useSignInPrompt';
import { useViewingUnread } from './useViewingUnread';

const GLASS = 'bg-white/40 backdrop-blur-2xl rounded-3xl shadow-[0_8px_48px_rgba(0,0,0,0.08)] border border-white/50 ring-1 ring-white/20';

/** My Account (/account/:tab): the sidebar with the user and their tabs, and the open tab. */
const MyAccountPage: React.FC = () => {
  const { t } = useTranslation(['account']);
  const { state, logout, logoutAllDevices } = useAppContext();
  const user = state.currentUser;
  const sellerTabs = !!user && hasSellerTabs(user);
  const { tab, openTab } = useAccountTab(!!user, sellerTabs);
  const unreadViewings = useViewingUnread(tab === 'viewings');
  const { data: pendingImports } = usePendingImportCount(sellerTabs);
  const signIn = useSignInPrompt();

  if (!user) return <SignedOutCard onSignIn={signIn} />;

  const handleLogout = () => {
    logout();
    navigate(paths.search());
  };

  return (
    <div className="bg-gradient-to-br from-slate-100 via-blue-50/60 to-indigo-50/40 min-h-screen flex flex-col">
      <SEO title={t('account:title')} description={t('account:description')} noindex={true} />
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 flex-grow">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          <div className="lg:col-span-1">
            <div className={`${GLASS} p-4`}>
              <SidebarProfile user={user} />
              <AccountNav
                tab={tab}
                sellerTabs={sellerTabs}
                unreadViewings={unreadViewings}
                pendingImports={pendingImports?.total}
                onOpen={openTab}
                onLogout={handleLogout}
              />
            </div>
          </div>
          <div className="lg:col-span-3">
            <div className={`${GLASS} p-6 sm:p-8 min-h-[600px]`}>
              <AccountTabContent tab={tab} user={user} sellerTabs={sellerTabs} onLogout={handleLogout} logoutAllDevices={logoutAllDevices} />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default MyAccountPage;
