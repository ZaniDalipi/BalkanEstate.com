import React from 'react';
import PremiumAiTools from './PremiumAiTools';
import PremiumMapTools from './PremiumMapTools';
import PremiumInsights from './PremiumInsights';
import PremiumPromotions from './PremiumPromotions';

/** The premium-features tab. */
const PremiumFeaturesTab: React.FC = () => (
  <div className="animate-fade-in">
    <PremiumAiTools />
    <PremiumMapTools />
    <PremiumInsights />
    <PremiumPromotions />
  </div>
);

export default PremiumFeaturesTab;
