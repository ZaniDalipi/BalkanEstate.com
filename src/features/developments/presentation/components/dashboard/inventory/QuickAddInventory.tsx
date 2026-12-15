import React, { useState } from 'react';
import { useInventoryMutations, useDevelopmentStructure } from '../../../hooks';
import { useResidenceBilling } from '../../../hooks/useResidenceBilling';
import { billingRefusal } from '../../../../domain/billingError';
import { canAddBuilding } from '../../../../domain/residencePlanView';
import { UnlockBuildingNotice } from '../billing/UnlockBuildingNotice';
import { useBillingText } from '../billing/useBillingText';
import { AddFloorsForm } from './AddFloorsForm';
import { AddUnitsForm } from './AddUnitsForm';
import { useApiErrorText } from '../../../hooks/useApiErrorText';
import { isZone, usesZones } from '../../../../domain/inventoryLayout';
import type { DevelopmentCategory } from '../../../../domain/types';
import { AddBuildingForm } from './AddBuildingForm';

interface QuickAddInventoryProps {
  developmentId: string;
  role?: string;
  category?: DevelopmentCategory;
}

/**
 * Inventory builder: add buildings, then floors (one or a range, named for
 * you), then units (numbered for you, one or several at a time). Resorts and
 * villa projects also add zones, whose villas skip the floor step.
 */
export const QuickAddInventory: React.FC<QuickAddInventoryProps> = ({ developmentId, role, category }) => {
  const apiText = useApiErrorText();
  const { buildings, floors } = useDevelopmentStructure(developmentId);
  const { createBuilding, createFloor, createUnit, isCreatingBuilding, isCreatingFloor, isCreatingUnit } = useInventoryMutations(developmentId);
  const { billing } = useResidenceBilling(developmentId);
  const { refusalText } = useBillingText();
  const atLimit = !!billing && !canAddBuilding(billing);
  const [error, setError] = useState<string | null>(null);
  const blocks = buildings.filter((b) => !isZone(b));
  const hasZone = blocks.length < buildings.length;

  const reportBuildingError = (err: unknown) => {
    if (err === null) return setError(null);
    const refusal = billingRefusal(err);
    setError(refusal ? refusalText(refusal) : apiText.text(err));
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {error}
        </div>
      )}
      {atLimit && billing ? (
        <UnlockBuildingNotice developmentId={developmentId} billing={billing} canBuy={role === 'owner'} />
      ) : (
      <AddBuildingForm withZones={usesZones(category)} isCreating={isCreatingBuilding} createBuilding={createBuilding} onError={reportBuildingError} />
      )}
      {blocks.length > 0 && (
        <AddFloorsForm developmentId={developmentId} buildings={blocks} floors={floors} createFloor={createFloor} isCreating={isCreatingFloor} onError={setError} />
      )}
      {(hasZone || (blocks.length > 0 && floors.length > 0)) && (
        <AddUnitsForm developmentId={developmentId} buildings={buildings} floors={floors} createUnit={createUnit} isCreating={isCreatingUnit} onError={setError} role={role} />
      )}
    </div>
  );
};
