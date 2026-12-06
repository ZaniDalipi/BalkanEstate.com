import type { TFunction } from 'i18next';
import type { Property } from '@/src/shared/types';
import type { SoftIconName } from '@/src/shared/illustrations';

export interface LuxuryChip { icon: SoftIconName; label: string }

/** At most five of a luxury villa's amenities, in this order. */
export function luxuryAmenityChips(property: Property, t: TFunction): LuxuryChip[] {
  const chips: LuxuryChip[] = [];
  const amenities: string[] = (property.amenities as string[]) || [];
  const has = (word: string) => amenities.some(a => a.toLowerCase().includes(word));
  if (property.hasPool) chips.push({ icon: 'pool', label: 'Pool' });
  if (property.hasGarden) chips.push({ icon: 'leaf', label: 'Garden' });
  if (has('sauna')) chips.push({ icon: 'spa', label: 'Sauna' });
  if (has('wine cellar')) chips.push({ icon: 'wine', label: t('property:ui.propertyCard.wineCellar', 'Wine Cellar') });
  if (has('panoramic')) chips.push({ icon: 'mountain', label: 'Panoramic' });
  if (property.breakfastIncluded) chips.push({ icon: 'kitchen', label: 'Breakfast' });
  if (property.towelsIncluded) chips.push({ icon: 'bath', label: 'Towels' });
  if (property.parkingIncluded) chips.push({ icon: 'car', label: 'Parking' });
  return chips.slice(0, 5);
}

/** The view a luxury villa's card names on its photo. */
export function viewTypeDisplay(t: TFunction): Record<string, LuxuryChip> {
  return {
    sea: { icon: 'sea', label: t('property:ui.propertyCard.seaView', 'Sea View') },
    mountain: { icon: 'mountain', label: 'Mountain' },
    park: { icon: 'tree', label: 'Forest/Lake' },
    city: { icon: 'city', label: t('property:ui.propertyCard.cityView', 'City View') },
    garden: { icon: 'flower', label: t('property:ui.propertyCard.gardenView', 'Garden View') },
    street: { icon: 'houses', label: t('property:ui.propertyCard.streetView', 'Street View') },
  };
}
