/**
 * Promotion Controllers
 * Re-exports all promotion-related controllers
 */

// Core operations
export {
  getPromotionTiers,
  getAgencyPromotionAllocation,
  getMyPromotions,
  cancelPromotion,
  getFeaturedProperties,
} from './coreController';

// Checkout, extension and payment
export {
  purchasePromotion,
  createPromotionCheckout,
  confirmPromotionPayment,
  extendPromotion,
  confirmExtensionPayment,
} from '../../modules/promotions/presentation/promotionController';

// Urgent badge
export {
  addUrgentBadge,
  confirmUrgentBadgePayment,
} from './urgentController';

// Auto-extend
export {
  updateAutoExtend,
  confirmAutoExtendPayment,
  getAutoExtendCheckout,
} from './autoExtendController';

// Stats and history
export {
  getPromotionStats,
  getPromotionHistory,
} from './statsController';
