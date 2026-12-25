import { useMemo } from 'react';
import type { Property } from '@/src/shared/types/models';
import { resolveConstruction } from '@/src/shared/property/construction';
import { attributeEntries, statsForType, type TypeAttribute } from '@/src/shared/property/typeAttributes';
import { attributesShownBySpaceGroups } from '@/src/shared/property/spaceItems';
import { getFloorPlans } from '@/src/shared/utils/floorplans';

/**
 * What the listing is described by, from the one table that decides it:
 * `headlineStats` is the short row at the top (the stats the search card
 * leads with, without the area), `detailAttributes` everything else the type
 * carries and the seller filled in, less what the grouped spaces card shows.
 * Also whether it is finished or still being built, and its floor plans.
 */
export function usePropertyFacts(property: Property) {
  const headlineStats = useMemo(
    () => attributeEntries(
      property as unknown as Record<string, unknown>,
      statsForType(property.propertyType).filter((stat) => stat !== 'sqft') as readonly TypeAttribute[],
    ),
    [property],
  );
  const detailAttributes = useMemo(
    () => {
      const shownAbove = new Set(headlineStats.map(({ attribute }) => attribute));
      const shownBelow = attributesShownBySpaceGroups(property.spaceItems);
      return attributeEntries(property as unknown as Record<string, unknown>)
        .filter(({ attribute }) => !shownAbove.has(attribute) && !shownBelow.has(attribute));
    },
    [property, headlineStats],
  );
  const construction = useMemo(() => resolveConstruction(property), [property]);
  const floorPlans = useMemo(() => getFloorPlans(property), [property]);
  return { headlineStats, detailAttributes, construction, floorPlans };
}
