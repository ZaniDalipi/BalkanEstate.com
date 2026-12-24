import React from 'react';
import BuyerPlans from './BuyerPlans';
import BuyerGuide from './BuyerGuide';

/** The buyers tab. */
const BuyersTab: React.FC = () => (
  <div className="animate-fade-in">
    <BuyerPlans />
    <BuyerGuide />
  </div>
);

export default BuyersTab;
