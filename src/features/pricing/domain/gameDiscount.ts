/** Plans a discount-game code is valid for (matches GAME_CODE_PLANS in the backend). */
export const GAME_DISCOUNT_PLANS = ['seller_pro_monthly', 'seller_pro_yearly', 'seller_enterprise_yearly'];

export interface WonDiscount {
  code?: string;
  proYearly?: number;
  validUntil?: string;
}

export interface GameDiscount {
  code: string;
  percent: number | undefined;
  validUntil: string | undefined;
}

/** The discount won in the listing-limit game, while it is still valid. */
export function activeGameDiscount(won: WonDiscount | null | undefined, now: Date): GameDiscount | null {
  if (!won?.code) return null;
  if (won.validUntil && !(new Date(won.validUntil) > now)) return null;
  return { code: won.code, percent: won.proYearly, validUntil: won.validUntil };
}

/** Whether a game code applies to a plan. */
export const gameCodeApplies = (discount: GameDiscount | null, productId: string) =>
  !!discount && GAME_DISCOUNT_PLANS.includes(productId);

/** Same rounding as the backend's DiscountCode.calculateDiscount. */
export const discounted = (price: number, percent: number) =>
  Math.round((price - price * (percent / 100)) * 100) / 100;
