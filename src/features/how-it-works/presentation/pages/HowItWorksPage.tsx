import React from 'react';
import Footer from '@/src/shared/components/layout/Footer';
import { useActiveTab } from '../hooks/useActiveTab';
import HowItWorksHero from '../components/shell/HowItWorksHero';
import VideoTutorials from '../components/shell/VideoTutorials';
import TabNav from '../components/shell/TabNav';
import HowItWorksCta from '../components/shell/HowItWorksCta';
import HowItWorksFaq from '../components/shell/HowItWorksFaq';
import GettingStartedTab from '../components/getting-started/GettingStartedTab';
import PremiumFeaturesTab from '../components/premium/PremiumFeaturesTab';
import AgenciesTab from '../components/roles/AgenciesTab';
import AgentsTab from '../components/roles/AgentsTab';
import BuyersTab from '../components/roles/BuyersTab';
import SellersTab from '../components/roles/SellersTab';

/** How it works: the header, the tutorial videos, one tab per audience, the call to action and the FAQ. */
const HowItWorksPage: React.FC = () => {
  const activeTab = useActiveTab();

  return (
    <div className="min-h-screen bg-gradient-to-b from-neutral-50 to-white relative">
      <HowItWorksHero />
      <VideoTutorials />
      <TabNav activeTab={activeTab} />

      {/* Content Sections */}
      <div className="max-w-6xl mx-auto px-4 py-12">
        {activeTab === 'getting-started' && <GettingStartedTab />}
        {activeTab === 'premium-features' && <PremiumFeaturesTab />}
        {activeTab === 'agencies' && <AgenciesTab />}
        {activeTab === 'agents' && <AgentsTab />}
        {activeTab === 'buyers' && <BuyersTab />}
        {activeTab === 'sellers' && <SellersTab />}
      </div>

      <HowItWorksCta />
      <HowItWorksFaq />
      <Footer />
    </div>
  );
};

export default HowItWorksPage;
