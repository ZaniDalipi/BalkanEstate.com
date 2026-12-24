import React from 'react';
import SellerPlans from './SellerPlans';
import SellerGuide from './SellerGuide';

/** The sellers tab. */
const SellersTab: React.FC = () => (
  <div className="animate-fade-in">
    <SellerPlans />
    <SellerGuide />
  </div>
);

export default SellersTab;
