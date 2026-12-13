import { useState } from 'react';
import { useUnitAdmin } from '../../../../hooks/useUnitAdmin';
import type { DashboardUnit, UnitImage } from '../../../../../domain/types';

/**
 * A unit's photos in the order to show: the new order as soon as it is
 * chosen, while it saves; the saved order again if saving fails (`error`).
 */
export function useUnitGalleryOrder(developmentId: string, unitId: string, gallery: UnitImage[], onUnit: (unit: DashboardUnit) => void) {
  const { reorderGallery, isReorderingGallery } = useUnitAdmin(developmentId);
  const [pending, setPending] = useState<string[] | null>(null);
  const [error, setError] = useState<unknown>(null);
  const byUrl = new Map(gallery.map((g) => [g.url, g]));
  const urls = pending ?? gallery.map((g) => g.url);
  const photos = urls.map((u) => byUrl.get(u)).filter((g): g is UnitImage => !!g);

  const save = async (next: string[]): Promise<boolean> => {
    setPending(next);
    setError(null);
    try {
      const { unit } = await reorderGallery({ unitId, urls: next });
      onUnit(unit);
      return true;
    } catch (err) {
      setError(err);
      return false;
    } finally {
      setPending(null);
    }
  };

  return { urls, photos, save, saving: isReorderingGallery, error };
}
