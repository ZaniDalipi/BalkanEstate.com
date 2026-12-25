/**
 * MapAgentAvatar - Interactive Agent Assistant for Map Recommendations
 *
 * A polished, modern agent avatar that:
 * - Shows property recommendations with beautiful cards
 * - Navigates between featured properties with map fly-to
 * - Has smooth animations and tier-specific styling
 *
 * @module MapAgentAvatar
 */
import React from 'react';
import { useMapAgentAvatar } from './agent-avatar/useMapAgentAvatar';
import { AgentPanel } from './agent-avatar/AgentPanel';
import { AgentToggleButton } from './agent-avatar/AgentToggleButton';
import { AgentHint } from './agent-avatar/AgentHint';

interface MapAgentAvatarProps {
  onPropertySelect: (propertyId: string) => void;
}

const MapAgentAvatar: React.FC<MapAgentAvatarProps> = ({ onPropertySelect }) => {
  const {
    currentMapFeatured, highlightedProperties, currentFeaturedIndex, tierConfig,
    isExpanded, setIsExpanded, showPanel, setShowPanel, isAnimating, showHint,
    handleNext, handlePrev, handleViewProperty, handleTogglePanel,
  } = useMapAgentAvatar(onPropertySelect);

  if (highlightedProperties.length === 0) {
    return null;
  }

  return (
    <div className="absolute bottom-36 md:bottom-auto md:top-20 right-2 md:right-3 z-[999] flex flex-col items-end gap-2">
      {/* Recommendation Panel - Compact for mobile */}
      {showPanel && currentMapFeatured && (
        <AgentPanel
          property={currentMapFeatured}
          properties={highlightedProperties}
          currentFeaturedIndex={currentFeaturedIndex}
          tierConfig={tierConfig}
          isAnimating={isAnimating}
          onClose={() => setShowPanel(false)}
          onPrev={handlePrev}
          onNext={handleNext}
          onView={handleViewProperty}
        />
      )}

      {/* Floating Agent Button - Modern Design */}
      <AgentToggleButton
        tierConfig={tierConfig}
        count={highlightedProperties.length}
        isExpanded={isExpanded}
        showPanel={showPanel}
        showHint={showHint}
        onHover={setIsExpanded}
        onToggle={handleTogglePanel}
      />

      {/* Initial hint message - shows briefly then fades */}
      {showHint && !showPanel && (
        <AgentHint tierConfig={tierConfig} count={highlightedProperties.length} />
      )}
    </div>
  );
};

export const MapAgentAvatarInner = MapAgentAvatar;
export default React.memo(MapAgentAvatar);
