import type { Property } from '@/src/shared/types';

const count = (n: number | undefined, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

/** The text shared with a listing's link (rooms only for buildings, then the area). */
export function shareText(property: Property): string {
  const details: string[] = [];
  if (property.propertyType !== 'land') {
    details.push(count(property.beds, 'bedroom', 'bedrooms'));
    details.push(count(property.baths, 'bathroom', 'bathrooms'));
    if (property.livingRooms) details.push(count(property.livingRooms, 'living room', 'living rooms'));
  }
  if (property.sqft) details.push(`${property.sqft}m²`);
  return `Check out this property: ${details.join(', ')}. See the 3D map tour and full details.`;
}
