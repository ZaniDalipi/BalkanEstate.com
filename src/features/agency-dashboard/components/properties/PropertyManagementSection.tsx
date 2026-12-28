import React, { useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useBulkOutcome, type BulkOutcome } from '../../hooks/useBulkOutcome';
import type { BulkPropertyActionPayload } from '../../types';
import BulkActions from './BulkActions';
import { useAgencyProperties, useAgencyAgents, useBulkPropertyAction } from '../../hooks';
import type { PropertyFilters } from '../../types';
import PropertyTable from './PropertyTable';
import PropertyFiltersBar from './PropertyFilters';

interface PropertyManagementSectionProps {
  agencyId: string;
}

const DEFAULT_LIMIT = 10;

const PropertyManagementSection: React.FC<PropertyManagementSectionProps> = ({ agencyId }) => {
  const { t } = useTranslation(['agencyDashboard', 'common']);
  const [filters, setFilters] = useState<PropertyFilters>({ page: 1, limit: DEFAULT_LIMIT });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const { properties, total, isLoading } = useAgencyProperties(agencyId, filters);
  const { agents } = useAgencyAgents(agencyId);
  const { outcomeOf, outcomeOfFailure } = useBulkOutcome();
  const [outcome, setOutcome] = useState<BulkOutcome | null>(null);
  const { bulkPropertyAction, isLoading: isBulkLoading } = useBulkPropertyAction(agencyId);

  const agentOptions = agents.map((a) => ({ id: a.userId, name: a.name }));

  const handleFiltersChange = useCallback((updated: PropertyFilters) => {
    setFilters({ ...updated, page: 1, limit: filters.limit });
    setSelectedIds([]);
  }, [filters.limit]);

  const handlePageChange = useCallback((page: number) => {
    setFilters((prev) => ({ ...prev, page }));
    setSelectedIds([]);
  }, []);

  const handleToggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((sid) => sid !== id) : [...prev, id]
    );
  }, []);

  const handleSelectAll = useCallback((ids: string[]) => {
    setSelectedIds((prev) => (prev.length === ids.length ? [] : ids));
  }, []);

  const handleBulkAction = async (action: BulkPropertyActionPayload['action']) => {
    if (selectedIds.length === 0) return;
    setOutcome(null);
    try {
      const result = await bulkPropertyAction({ action, propertyIds: selectedIds });
      setOutcome(outcomeOf(result));
      setSelectedIds([]);
    } catch (error: unknown) {
      setOutcome(outcomeOfFailure(error));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">
          {t('agencyDashboard:properties.title', 'Property Management')}
        </h2>
        {selectedIds.length > 0 && <BulkActions count={selectedIds.length} isBusy={isBulkLoading} onAction={(action) => { void handleBulkAction(action); }} />}
      </div>
      {outcome && <p role={outcome.failed ? 'alert' : 'status'} className={`text-sm ${outcome.failed ? 'text-red-700' : 'text-emerald-700'}`}>{outcome.text}</p>}

      <PropertyFiltersBar
        filters={filters}
        onFiltersChange={handleFiltersChange}
        agents={agentOptions}
      />

      <PropertyTable
        properties={properties}
        isLoading={isLoading}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onSelectAll={handleSelectAll}
        total={total}
        page={filters.page ?? 1}
        limit={filters.limit ?? DEFAULT_LIMIT}
        onPageChange={handlePageChange}
      />
    </div>
  );
};

export default PropertyManagementSection;
