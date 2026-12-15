/** Query keys of the open-houses feature (same shapes as before the move). */
export const openHouseKeys = {
  all: ['openHouses'] as const,
  property: (propertyId: string) => [...openHouseKeys.all, 'property', propertyId] as const,
  mine: (propertyId?: string) => [...openHouseKeys.all, 'mine', propertyId ?? 'all'] as const,
};
