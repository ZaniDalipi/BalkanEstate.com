import React from 'react';
import type { Property } from '@/src/shared/types/models';
import { useRentalHistory } from '../hooks/history/useRentalHistory';
import HistoryHeader from './history/HistoryHeader';
import HistorySummary from './history/HistorySummary';
import HistoryAddForm from './history/HistoryAddForm';
import HistoryTimeline from './history/HistoryTimeline';

interface RentalHistorySectionProps {
  property: Property;
  isOwner: boolean;
  onPropertyUpdate?: (property: Property) => void;
}

/** Past and current lets of a rental with their income. Owners add and delete past lets. */
const RentalHistorySection: React.FC<RentalHistorySectionProps> = ({ property, isOwner, onPropertyUpdate }) => {
  const h = useRentalHistory(property, onPropertyUpdate);

  if (property.listingType !== 'rent') return null;
  if (!isOwner && h.entries.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
      <HistoryHeader isOwner={isOwner} onToggleAdd={() => h.setShowAddForm(!h.showAddForm)} />
      <div className="p-4 sm:p-6">
        {h.entries.length > 0 && <HistorySummary h={h} />}
        {h.showAddForm && isOwner && <HistoryAddForm h={h} />}
        <HistoryTimeline h={h} isOwner={isOwner} rentedUntil={property.rentedUntil} />
      </div>
    </div>
  );
};

export default RentalHistorySection;
