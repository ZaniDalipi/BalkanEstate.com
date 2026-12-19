import type { SoftIconName } from '@/src/shared/illustrations';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';

/** Each category's colour, used where a business has no banner or logo of its own. */
export const CATEGORY_GRADIENTS: Record<string, string> = {
  construction: 'bg-amber-600',
  renovation: 'bg-primary',
  cleaning: 'bg-emerald-600',
  moving: 'bg-indigo-600',
  interior_design: 'bg-rose-600',
  architecture: 'bg-slate-600',
  plumbing: 'bg-sky-600',
  electrical: 'bg-yellow-600',
  landscaping: 'bg-green-600',
  security: 'bg-red-600',
  real_estate_law: 'bg-primary-dark',
  insurance: 'bg-cyan-700',
  home_inspection: 'bg-orange-600',
  pest_control: 'bg-lime-700',
  painting: 'bg-purple-600',
  roofing: 'bg-stone-600',
  hvac: 'bg-blue-500',
  furniture: 'bg-amber-700',
  appliances: 'bg-gray-600',
  other: 'bg-primary',
};

export const CATEGORY_ICONS: Record<string, SoftIconName> = {
  construction: 'crane',
  renovation: 'wrench',
  cleaning: 'sparkles',
  moving: 'car',
  interior_design: 'sofa',
  architecture: 'ruler',
  plumbing: 'bath',
  electrical: 'bolt',
  landscaping: 'tree',
  security: 'lock',
  real_estate_law: 'scales',
  insurance: 'shield',
  home_inspection: 'search',
  pest_control: 'warning',
  painting: 'pencil',
  roofing: 'home',
  hvac: 'snowflake',
  furniture: 'bed',
  appliances: 'kitchen',
  other: 'clipboard',
};

export const categoryGradient = (category: string): string => CATEGORY_GRADIENTS[category] ?? CATEGORY_GRADIENTS.other;
export const categoryIcon = (category: string): SoftIconName => CATEGORY_ICONS[category] ?? CATEGORY_ICONS.other;

/** The category as shown: the owner's own words for "other", the translation otherwise. */
export const categoryLabel = (
  l: Pick<BusinessListing, 'category' | 'customCategory'>,
  t: (key: string) => string,
): string => (l.category === 'other' && l.customCategory ? l.customCategory : t(`categories.${l.category}`));
