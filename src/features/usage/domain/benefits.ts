import type { ProductValues } from '@/src/shared/utils/featurePlaceholders';
import { numbersToPlaceholders } from '@/src/shared/utils/syncProductNumbers';
import type { LimitName, UsageLine } from './usage';

export type Amount = Pick<UsageLine, 'name' | 'allowed' | 'renewsAt' | 'sharedBy'>;

const FIELDS: Partial<Record<LimitName, keyof ProductValues>> = {
  listings: 'listingsLimit', saved_searches: 'savedSearchesLimit', ai_messages: 'aiMessagesLimit', ai_insights: 'aiInsightsLimit',
  image_descriptions: 'imageDescriptionLimit', room_styles: 'roomStyleLimit', promotion_coupons: 'promotionCoupons',
};
const fieldsOf = (): [LimitName, keyof ProductValues][] => Object.entries(FIELDS) as [LimitName, keyof ProductValues][];

/** What the account really has, with what staff added; the plan's own numbers when that could not be read. What it does not have is left out. */
export const amountsOf = (lines: readonly UsageLine[] | undefined, product: ProductValues | null): Amount[] => {
  const all: Amount[] = lines ? [...lines] : fieldsOf().map(([name, field]) => ({ name, allowed: Number(product?.[field] ?? 0), renewsAt: null, sharedBy: null }));
  return all.filter(({ allowed }) => allowed !== 0);
};

const COUNTED = new Set<string>([...fieldsOf().map(([, field]) => field), 'privateListings', 'highlightedCoupons', 'premiumCoupons', 'featuredCoupons']);
const UNLIMITED_AI = /^(?:save )?unlimited (?:ai|insights|(?:saved )?search)/i;

/** The lines of a plan's text that say more than the amounts, once each. */
export const otherLines = (features: readonly string[], product: ProductValues | null): string[] => [...new Set(features)].filter((feature) => {
  const fields = [...numbersToPlaceholders(feature, product ?? {}).matchAll(/\{(\w+)\}/g)].map(([, field]) => field);
  return !UNLIMITED_AI.test(feature) && !fields.some((field) => COUNTED.has(field));
});
