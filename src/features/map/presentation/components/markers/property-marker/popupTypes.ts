import type { resolveDisplayArea } from '@/shared/property/area';
import type { getPriceReductionInfo } from '@/src/shared/utils/priceUtils';

/** The price facts a popup shows (current price, and the drop if there is one). */
export type PopupPriceInfo = ReturnType<typeof getPriceReductionInfo>;
/** The size a popup shows, resolved from whatever row the map loaded. */
export type PopupArea = ReturnType<typeof resolveDisplayArea>;
