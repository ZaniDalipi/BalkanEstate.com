import { useMutation, useQueryClient } from '@tanstack/react-query';
import { developmentKeys } from '../../data/developmentKeys';
import {
  deleteStructure,
  getStructureDeleteImpact,
  updateBuilding,
  updateFloor,
  type StructureKind,
} from '../../data/developmentsApi';
import type { BuildingKind } from '../../domain/types';

/**
 * Rename / delete a building or floor, or switch a building between zone and apartment block. Every write refreshes
 * the structure, inventory, pictures and public pages of the development.
 */
export function useStructureActions(developmentId: string) {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: developmentKeys.structure(developmentId) }),
      qc.invalidateQueries({ queryKey: developmentKeys.unitsAll(developmentId) }),
      qc.invalidateQueries({ queryKey: developmentKeys.scenes(developmentId) }),
      qc.invalidateQueries({ queryKey: developmentKeys.detail(developmentId) }),
      qc.invalidateQueries({ queryKey: developmentKeys.public() }),
    ]);

  const rename = useMutation({
    mutationFn: async ({ kind, id, name }: { kind: StructureKind; id: string; name: string }): Promise<void> => {
      if (kind === 'building') await updateBuilding(developmentId, id, { name });
      else await updateFloor(developmentId, id, { label: name });
    },
    onSuccess: refresh,
  });
  const changeKind = useMutation({
    mutationFn: ({ id, kind }: { id: string; kind: BuildingKind }) => updateBuilding(developmentId, id, { kind }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: ({ kind, id }: { kind: StructureKind; id: string }) => deleteStructure(developmentId, kind, id),
    onSuccess: refresh,
  });

  return {
    rename: rename.mutateAsync,
    remove: remove.mutateAsync,
    /** Zone ⇄ apartment block; the server refuses a zone of a building with several floors. */
    changeKind: changeKind.mutateAsync,
    impact: (kind: StructureKind, id: string) => getStructureDeleteImpact(developmentId, kind, id),
    isBusy: rename.isPending || remove.isPending || changeKind.isPending,
    isChangingKind: changeKind.isPending,
  };
}
