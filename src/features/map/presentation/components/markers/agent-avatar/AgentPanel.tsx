import React from 'react';
import type { HighlightedProperty } from '../../../context/HighlightedPropertiesContext';
import type { AgentTierConfig } from './tierConfig';
import { AgentPanelHeader } from './AgentPanelHeader';
import { AgentListingPreview } from './AgentListingPreview';
import { AgentListingStats } from './AgentListingStats';
import { AgentPanelNav } from './AgentPanelNav';
import { AgentPanelFooter } from './AgentPanelFooter';

interface AgentPanelProps {
  property: HighlightedProperty;
  properties: HighlightedProperty[];
  currentFeaturedIndex: number;
  tierConfig: AgentTierConfig;
  isAnimating: boolean;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onView: () => void;
}

/** The recommendation panel: the tier banner, the listing, Prev/Next and View details. */
export const AgentPanel: React.FC<AgentPanelProps> = ({
  property, properties, currentFeaturedIndex, tierConfig, isAnimating, onClose, onPrev, onNext, onView,
}) => (
    <div
      className="animate-fade-in w-[160px] xs:w-[180px] sm:w-[220px] md:w-[260px] max-w-[calc(100vw-24px)] bg-white/95 backdrop-blur-md rounded-xl shadow-lg overflow-hidden max-h-[40vh] xs:max-h-[45vh] sm:max-h-[50vh] md:max-h-[60vh] overflow-y-auto"
      style={{
        border: `2px solid ${tierConfig.color}`,
        boxShadow: `0 6px 24px ${tierConfig.color}25, 0 2px 8px rgba(0,0,0,0.1)`,
      }}
    >
      <AgentPanelHeader tierConfig={tierConfig} onClose={onClose} />

      {/* Property Card - more compact on mobile */}
      <div className="p-2 sm:p-2.5">
        <AgentListingPreview property={property} onView={onView} />

        {/* Property Stats - more compact grid */}
        <AgentListingStats property={property} />

        {/* Navigation Controls - more compact */}
        <AgentPanelNav
          properties={properties}
          currentFeaturedIndex={currentFeaturedIndex}
          tierConfig={tierConfig}
          isAnimating={isAnimating}
          onPrev={onPrev}
          onNext={onNext}
        />
      </div>

      <AgentPanelFooter currentFeaturedIndex={currentFeaturedIndex} total={properties.length} tierConfig={tierConfig} onView={onView} />
    </div>
);
