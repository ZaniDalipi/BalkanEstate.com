import { useState } from 'react';
import { useDevelopmentUnits } from '../../../hooks';
import type { DevelopmentBuilding, DevelopmentFloor } from '../../../../domain/types';
import { isZone } from '../../../../domain/inventoryLayout';

/**
 * Where new units go: a building and one of its floors, or a zone (villas), which needs no floor —
 * the server keeps a zone's homes on its one level. `ready` says a number can be suggested and saved.
 */
export const useUnitTarget = (developmentId: string, buildings: DevelopmentBuilding[], floors: DevelopmentFloor[]) => {
  const [chosenBuilding, setChosenBuilding] = useState('');
  const [floorId, setFloorId] = useState('');

  const buildingId = chosenBuilding || (buildings.length === 1 ? buildings[0].id : '');
  const building = buildings.find((b) => b.id === buildingId);
  const zone = isZone(building);
  const buildingFloors = floors.filter((f) => f.buildingId === buildingId).sort((a, b) => a.level - b.level);
  const floor = zone ? undefined : buildingFloors.find((f) => f.id === floorId);
  // A zone's numbers run across the whole zone; a building's per floor.
  const scope = zone ? { buildingId, limit: 200 } : { floorId: floor?.id, limit: 200 };
  const { units } = useDevelopmentUnits(zone || floor ? developmentId : undefined, scope);

  return {
    buildingId,
    building,
    zone,
    buildingFloors,
    floorId,
    setFloorId,
    floor,
    ready: zone || !!floor,
    /** Level the suggested numbers start from (a zone's homes sit on the ground level). */
    level: zone ? 0 : floor?.level ?? 0,
    existingNumbers: units.map((u) => u.unitNumber),
    chooseBuilding: (id: string, keepLevel?: number) => {
      setChosenBuilding(id);
      const match = keepLevel === undefined ? undefined : floors.find((f) => f.buildingId === id && f.level === keepLevel);
      setFloorId(match?.id ?? '');
    },
  };
};
