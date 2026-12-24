import React from 'react';
import GettingStartedIntro from './GettingStartedIntro';
import AccountAndMapSteps from './AccountAndMapSteps';
import SaveAndContactSteps from './SaveAndContactSteps';
import ListingStep from './ListingStep';
import SettingsAndTips from './SettingsAndTips';

/** The getting-started tab: an overview, then the six steps and quick tips. */
const GettingStartedTab: React.FC = () => (
  <div className="animate-fade-in">
    <GettingStartedIntro />
    <AccountAndMapSteps />
    <SaveAndContactSteps />
    <ListingStep />
    <SettingsAndTips />
  </div>
);

export default GettingStartedTab;
