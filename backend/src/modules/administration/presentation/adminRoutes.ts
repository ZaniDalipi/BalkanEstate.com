/**
 * The admin API's route table. Every route needs a signed-in admin and is
 * written to the audit log; the handlers live in the module that owns the data.
 */
import express from 'express';
import { protect } from '../../../middleware/auth';
import { checkAdminAddress, checkAdminRole, logAdminAction } from '../../../middleware/adminAuth';
import { requireRecentPassword } from '../../identity';
import { requireAdminPermission } from './requireAdminPermission';
import { valuationAdminRouter } from '../../valuation';
import { getAllAgenciesAdmin, getAgencyDetailAdmin, updateAgency, deleteAgency } from './adminAgencyController';
import {
  getAllInquiries,
  getInquiryById,
  updateInquiry,
  deleteInquiry,
  bulkUpdateInquiryStatus,
  getInquiryStats,
} from './adminInquiryController';
import { getPendingLicenses, approveLicense, rejectLicense } from './adminLicenseController';
import {
  getAllPropertiesAdmin,
  updateProperty,
  deleteProperty,
  getVillaApprovals,
  approveVilla,
  rejectVilla,
} from './adminPropertyController';
import {
  fixPropertyCoordinates,
  fixSinglePropertyCoordinates,
  getPropertiesMissingCoords,
} from './adminPropertyCoordinatesController';
import { getAdminStats, getSystemConfig, syncPropertySchema } from './adminStatsController';
import {
  getAllUsers,
  updateUserAdmin,
  updateUserRoleAdmin,
  getSuperAdminStatus,
  claimSuperAdmin,
  deleteUser,
} from './adminUserController';
import {
  getAllSubscriptions,
  getSubscriptionById,
  getAllPayments,
  getPaymentById,
  getPaymentStats,
  activateUserSubscription,
  cancelSubscription,
  deactivateUserSubscription,
  adjustListingLimit,
  adjustAgencyListingLimit,
  activateAgencySubscription,
  deactivateAgencySubscription,
  getAgencySubscriptionHistory,
  manageUserSubscription,
  getCarryoverStats,
  triggerSubscriptionRenewal,
  updateCarryoverFields,
  getProductConfig,
  getAllProducts,
  updateUserListingCounter,
  getOrders,
  postAcceptOrder,
  postDismissOrder,
  postRefund,
} from '../../billing/module';
import { getActivityLogs, getDailySummary, getUserActivityLogs } from './activityLogController';
import {
  createResidenceCodesAdmin,
  deleteResidenceCodeAdmin,
  listResidenceCodesAdmin,
  updateResidenceCodeAdmin,
  addAgencyExtraAdmin,
  getAgencyAllowanceAdmin,
  grantResidenceAdmin,
  listResidencesAdmin,
  setBuildingLimitAdmin,
} from '../../residences/module';
import { getAllBusinessListingsAdmin, adminDeleteBusinessListing } from '../../business-directory/module';
import {
  getAllContent,
  createContent,
  updateContent,
  deleteContent,
  adminContentRouter,
  deleteTestimonialAdmin,
  listTestimonialsAdmin,
  updateTestimonialAdmin,
} from '../../content/module';
import {
  getAllAdBanners, createAdBanner, updateAdBanner, deleteAdBanner, uploadAdBannerImage,
  getAllDiscountCodes, createDiscountCode, generateDiscountCodes, deactivateDiscountCode, markDiscountCodeSent, deleteDiscountCode,
} from '../../promotions/module';
import {
  getSiteSettings,
  updateSiteSettings,
  resetSiteSettings,
  uploadSiteLogo,
  uploadEmailLogo,
} from './siteSettingsController';
import {
  getAllEmailConfigs,
  getEmailConfigByKey,
  updateEmailConfig,
  toggleEmailStatus,
  resetEmailConfig,
  resetAllEmailConfigs,
  syncMissingEmailConfigs,
  sendTestEmail,
  previewEmail,
  previewMinimalisticTemplate,
  getEmailCategories,
  createEmailConfig,
  deleteEmailConfig,
  duplicateEmailConfig,
} from '../../notifications/module';
import { getSystemSettings, updateSystemSettings, resetSystemSettings } from './systemSettingsController';
import { getArchivedListingsAdmin } from '../../properties/module';
import { getAdminAlertSettings, testAdminAlert, updateAdminAlertSettings } from './adminAlertSettingsController';
import {
  ensureCityDirectoryEntry,
  listCityDirectory,
  clearCityPhoto,
  listCityPhotos,
  setCityPhoto,
  uploadCityPhoto,
  createCityShowcase,
  deleteCityShowcase,
  importCityShowcase,
  listCityShowcaseAdmin,
  updateCityShowcase,
  uploadCityShowcaseImage,
  createVillaDestination,
  deleteVillaDestination,
  importDefaultVillaDestinations,
  listVillaDestinationsAdmin,
  updateVillaDestination,
  uploadVillaDestinationImage,
} from '../../market/module';
import { adBannerUpload, cityShowcaseImageUpload, destinationImageUpload, logoUpload } from './adminUploads';
import {
  resendProWelcome,
  runMonthlyCouponRefresh,
  sendTestAgencyCoupon,
  sendTestMonthlyCoupon,
  triggerDailyActivityReport,
} from './testEmailController';

const router = express.Router();

// All admin routes require: authentication + admin role
router.use(checkAdminAddress);
router.use(protect);
router.use(checkAdminRole);
router.use(requireAdminPermission);

// ===== Valuations and referrals =====
router.use(valuationAdminRouter);

// ===== Dashboard and activity =====
router.get('/stats', logAdminAction('VIEW_ADMIN_STATS'), getAdminStats);
router.get('/config', getSystemConfig);
router.get('/activity-logs', logAdminAction('VIEW_ACTIVITY_LOGS'), getActivityLogs);
router.get('/activity-logs/summary', logAdminAction('VIEW_ACTIVITY_SUMMARY'), getDailySummary);
router.get('/activity-logs/user/:userId', logAdminAction('VIEW_USER_ACTIVITY'), getUserActivityLogs);

// ===== Users =====
router.get('/users', logAdminAction('VIEW_USERS'), getAllUsers);
router.patch('/users/:id', logAdminAction('UPDATE_USER'), updateUserAdmin);
router.put('/users/:id/role', logAdminAction('UPDATE_USER_ROLE'), updateUserRoleAdmin);
router.get('/super-admin/status', getSuperAdminStatus);
router.post('/super-admin/claim', logAdminAction('CLAIM_SUPER_ADMIN'), claimSuperAdmin);
router.delete('/users/:id', logAdminAction('DELETE_USER'), deleteUser);

// ===== Agencies =====
router.get('/agencies', logAdminAction('VIEW_AGENCIES'), getAllAgenciesAdmin);
router.get('/agencies/:agencyId/subscription', logAdminAction('VIEW_AGENCY_SUBSCRIPTION'), getAgencySubscriptionHistory);
router.post('/agencies/:agencyId/subscription/activate', logAdminAction('ACTIVATE_AGENCY_SUBSCRIPTION'), activateAgencySubscription);
router.post('/agencies/:agencyId/subscription/deactivate', logAdminAction('DEACTIVATE_AGENCY_SUBSCRIPTION'), deactivateAgencySubscription);
router.patch('/agencies/:agencyId/listing-limit', logAdminAction('ADJUST_AGENCY_LISTING_LIMIT'), adjustAgencyListingLimit);
router.get('/agencies/:agencyId/residence-allowance', logAdminAction('VIEW_AGENCY_RESIDENCES'), getAgencyAllowanceAdmin);
router.post('/agencies/:agencyId/residence-allowance', logAdminAction('ADD_AGENCY_RESIDENCES'), addAgencyExtraAdmin);
router.get('/agencies/:id', logAdminAction('VIEW_AGENCY_DETAIL'), getAgencyDetailAdmin);

// ===== Residences (no payment provider yet: limits and passes are set here) =====
router.get('/residences', logAdminAction('VIEW_RESIDENCES'), listResidencesAdmin);

// Unlock codes for Residence Passes and extra buildings (declared before /residences/:id/…).
router.get('/residences/codes', logAdminAction('VIEW_RESIDENCE_CODES'), listResidenceCodesAdmin);
router.post('/residences/codes', logAdminAction('CREATE_RESIDENCE_CODES'), createResidenceCodesAdmin);
router.patch('/residences/codes/:id', logAdminAction('UPDATE_RESIDENCE_CODE'), updateResidenceCodeAdmin);
router.delete('/residences/codes/:id', logAdminAction('DELETE_RESIDENCE_CODE'), deleteResidenceCodeAdmin);
router.patch('/residences/:id/building-limit', logAdminAction('SET_RESIDENCE_BUILDING_LIMIT'), setBuildingLimitAdmin);
router.post('/residences/:id/grant', logAdminAction('GRANT_RESIDENCE_PASS'), grantResidenceAdmin);

// ===== Agency edits =====
router.patch('/agencies/:id', logAdminAction('UPDATE_AGENCY'), updateAgency);
router.delete('/agencies/:id', logAdminAction('DELETE_AGENCY'), deleteAgency);

// ===== Listings =====
router.get('/properties', logAdminAction('VIEW_PROPERTIES'), getAllPropertiesAdmin);
router.patch('/properties/:id', logAdminAction('UPDATE_PROPERTY'), updateProperty);
router.delete('/properties/:id', logAdminAction('DELETE_PROPERTY'), deleteProperty);
router.get('/properties-missing-coords', logAdminAction('VIEW_MISSING_COORDS'), getPropertiesMissingCoords);
router.post('/fix-coordinates', logAdminAction('FIX_COORDINATES'), fixPropertyCoordinates);
router.post('/fix-coordinates/:propertyId', logAdminAction('FIX_SINGLE_COORDINATES'), fixSinglePropertyCoordinates);
router.post('/sync-property-schema', logAdminAction('SYNC_PROPERTY_SCHEMA'), syncPropertySchema);
router.get('/archived-listings', logAdminAction('VIEW_ARCHIVED_LISTINGS'), getArchivedListingsAdmin);

// ===== Business directory =====
router.get('/business-listings', logAdminAction('VIEW_BUSINESS_LISTINGS'), getAllBusinessListingsAdmin);
router.delete('/business-listings/:id', logAdminAction('DELETE_BUSINESS_LISTING'), adminDeleteBusinessListing);

// ===== Discount codes =====
router.get('/discount-codes', logAdminAction('VIEW_DISCOUNT_CODES'), getAllDiscountCodes);
router.post('/discount-codes', logAdminAction('CREATE_DISCOUNT_CODE'), createDiscountCode);
router.post('/discount-codes/generate', logAdminAction('GENERATE_DISCOUNT_CODES'), generateDiscountCodes);
router.patch('/discount-codes/:id/deactivate', logAdminAction('DEACTIVATE_DISCOUNT_CODE'), deactivateDiscountCode);
router.patch('/discount-codes/:id/mark-sent', logAdminAction('MARK_DISCOUNT_CODE_SENT'), markDiscountCodeSent);
router.delete('/discount-codes/:id', logAdminAction('DELETE_DISCOUNT_CODE'), deleteDiscountCode);

// ===== Inquiries =====
router.get('/inquiries/stats', logAdminAction('VIEW_INQUIRY_STATS'), getInquiryStats);
router.get('/inquiries', logAdminAction('VIEW_INQUIRIES'), getAllInquiries);
router.get('/inquiries/:id', logAdminAction('VIEW_INQUIRY'), getInquiryById);
router.patch('/inquiries/bulk-status', logAdminAction('BULK_UPDATE_INQUIRIES'), bulkUpdateInquiryStatus);
router.patch('/inquiries/:id', logAdminAction('UPDATE_INQUIRY'), updateInquiry);
router.delete('/inquiries/:id', logAdminAction('DELETE_INQUIRY'), deleteInquiry);

// ===== Subscriptions and payments =====
router.get('/subscriptions', logAdminAction('VIEW_SUBSCRIPTIONS'), getAllSubscriptions);
router.get('/subscriptions/products', logAdminAction('VIEW_PRODUCTS'), getAllProducts);
router.get('/subscriptions/:id', logAdminAction('VIEW_SUBSCRIPTION'), getSubscriptionById);
router.post('/subscriptions/activate', logAdminAction('ACTIVATE_SUBSCRIPTION'), activateUserSubscription);
router.post('/subscriptions/:id/cancel', logAdminAction('CANCEL_SUBSCRIPTION'), cancelSubscription);
router.post('/subscriptions/:id/deactivate', logAdminAction('DEACTIVATE_SUBSCRIPTION'), deactivateUserSubscription);
router.patch('/subscriptions/listing-limit/:userId', logAdminAction('ADJUST_LISTING_LIMIT'), adjustListingLimit);
router.patch('/users/:userId/listing-counter', logAdminAction('UPDATE_LISTING_COUNTER'), updateUserListingCounter);
router.patch('/subscriptions/manage/:userId', logAdminAction('MANAGE_USER_SUBSCRIPTION'), manageUserSubscription);
router.get('/payments/stats', logAdminAction('VIEW_PAYMENT_STATS'), getPaymentStats);
router.get('/payments', logAdminAction('VIEW_PAYMENTS'), getAllPayments);
router.get('/payments/orders', logAdminAction('VIEW_PAYMENT_ORDERS'), getOrders);
router.post('/payments/orders/:orderId/accept', logAdminAction('ACCEPT_PAYMENT_ORDER'), postAcceptOrder);
router.post('/payments/orders/:orderId/dismiss', logAdminAction('DISMISS_PAYMENT_ORDER'), postDismissOrder);
router.post('/payments/orders/:orderId/refund', logAdminAction('REFUND_PAYMENT_ORDER'), postRefund);
router.get('/payments/:id', logAdminAction('VIEW_PAYMENT'), getPaymentById);

// ===== Listing carryover: test and repair =====
router.get('/subscriptions/product-config/:productId', logAdminAction('VIEW_PRODUCT_CONFIG'), getProductConfig);
router.get('/subscriptions/carryover/:userId', logAdminAction('VIEW_CARRYOVER_STATS'), getCarryoverStats);
router.post('/subscriptions/trigger-renewal/:userId', logAdminAction('TRIGGER_RENEWAL'), triggerSubscriptionRenewal);
router.patch('/subscriptions/carryover/:userId', logAdminAction('UPDATE_CARRYOVER_FIELDS'), updateCarryoverFields);

// ===== Test emails =====
router.post('/test-emails/monthly-coupon', logAdminAction('TEST_EMAIL_MONTHLY_COUPON'), sendTestMonthlyCoupon);
router.post('/test-emails/agency-coupon', logAdminAction('TEST_EMAIL_AGENCY_COUPON'), sendTestAgencyCoupon);
router.post('/test-emails/run-monthly-refresh', logAdminAction('RUN_MONTHLY_COUPON_REFRESH'), runMonthlyCouponRefresh);
router.post('/test-emails/resend-pro-welcome', logAdminAction('RESEND_PRO_WELCOME_EMAIL'), resendProWelcome);
router.post('/test-emails/daily-activity-report', logAdminAction('TRIGGER_DAILY_REPORT'), triggerDailyActivityReport);

// ===== Approval queues: licenses and luxury villas =====
router.get('/pending-licenses', logAdminAction('VIEW_PENDING_LICENSES'), getPendingLicenses);
router.post('/approve-license/:userId', logAdminAction('APPROVE_LICENSE'), approveLicense);
router.post('/reject-license/:userId', logAdminAction('REJECT_LICENSE'), rejectLicense);

// Luxury villa approval queue
router.get('/villa-approvals', logAdminAction('VIEW_VILLA_APPROVALS'), getVillaApprovals);
router.post('/villa-approvals/:id/approve', logAdminAction('APPROVE_VILLA'), approveVilla);
router.post('/villa-approvals/:id/reject', logAdminAction('REJECT_VILLA'), rejectVilla);

// ===== Site content (YouTube links only, no video uploads) =====
router.get('/site-content', logAdminAction('VIEW_SITE_CONTENT'), getAllContent);
router.post('/site-content', logAdminAction('CREATE_SITE_CONTENT'), createContent);
router.patch('/site-content/:id', logAdminAction('UPDATE_SITE_CONTENT'), updateContent);
router.delete('/site-content/:id', logAdminAction('DELETE_SITE_CONTENT'), deleteContent);

// ===== Site settings =====
router.get('/site-settings', logAdminAction('VIEW_SITE_SETTINGS'), getSiteSettings);
router.patch('/site-settings', logAdminAction('UPDATE_SITE_SETTINGS'), updateSiteSettings);
router.post('/site-settings/reset', logAdminAction('RESET_SITE_SETTINGS'), resetSiteSettings);
router.post('/site-settings/upload-logo', logAdminAction('UPLOAD_SITE_LOGO'), logoUpload.single('logo'), uploadSiteLogo);
router.post('/site-settings/upload-email-logo', logAdminAction('UPLOAD_EMAIL_LOGO'), logoUpload.single('logo'), uploadEmailLogo);

// ===== Ad banners =====
// Banner management, under a neutral path so an ad blocker cannot break the
// admin screens. The old /ad-banners paths stay mounted for compatibility.
for (const base of ['/promo-slots', '/ad-banners']) {
  router.get(base, logAdminAction('VIEW_AD_BANNERS'), getAllAdBanners);
  router.post(base, logAdminAction('CREATE_AD_BANNER'), createAdBanner);
  router.patch(`${base}/:id`, logAdminAction('UPDATE_AD_BANNER'), updateAdBanner);
  router.delete(`${base}/:id`, logAdminAction('DELETE_AD_BANNER'), deleteAdBanner);
  router.post(`${base}/upload-image`, logAdminAction('UPLOAD_AD_BANNER_IMAGE'), adBannerUpload.single('image'), uploadAdBannerImage);
}

// ===== System settings and admin alerts =====
router.get('/system-settings', logAdminAction('VIEW_SYSTEM_SETTINGS'), getSystemSettings);
router.patch('/system-settings', requireRecentPassword, logAdminAction('UPDATE_SYSTEM_SETTINGS'), updateSystemSettings);
router.post('/system-settings/reset', requireRecentPassword, logAdminAction('RESET_SYSTEM_SETTINGS'), resetSystemSettings);
router.get('/alert-settings', logAdminAction('VIEW_ALERT_SETTINGS'), getAdminAlertSettings);
router.put('/alert-settings', logAdminAction('UPDATE_ALERT_SETTINGS'), updateAdminAlertSettings);
router.post('/alert-settings/test', logAdminAction('TEST_ALERT_EMAIL'), testAdminAlert);

// ===== Email templates =====
router.get('/email-configs', logAdminAction('VIEW_EMAIL_CONFIGS'), getAllEmailConfigs);
router.get('/email-configs/categories', logAdminAction('VIEW_EMAIL_CATEGORIES'), getEmailCategories);
router.post('/email-configs', logAdminAction('CREATE_EMAIL_CONFIG'), createEmailConfig);
router.post('/email-configs/reset-all', logAdminAction('RESET_ALL_EMAIL_CONFIGS'), resetAllEmailConfigs);
router.post('/email-configs/sync-missing', logAdminAction('SYNC_MISSING_EMAIL_CONFIGS'), syncMissingEmailConfigs);
router.get('/email-configs/:key', logAdminAction('VIEW_EMAIL_CONFIG'), getEmailConfigByKey);
router.patch('/email-configs/:key', logAdminAction('UPDATE_EMAIL_CONFIG'), updateEmailConfig);
router.delete('/email-configs/:key', logAdminAction('DELETE_EMAIL_CONFIG'), deleteEmailConfig);
router.post('/email-configs/:key/toggle', logAdminAction('TOGGLE_EMAIL_STATUS'), toggleEmailStatus);
router.post('/email-configs/:key/reset', logAdminAction('RESET_EMAIL_CONFIG'), resetEmailConfig);
router.post('/email-configs/:key/duplicate', logAdminAction('DUPLICATE_EMAIL_CONFIG'), duplicateEmailConfig);
router.post('/email-configs/:key/test', logAdminAction('SEND_TEST_EMAIL'), sendTestEmail);
router.post('/email-configs/:key/preview', logAdminAction('PREVIEW_EMAIL'), previewEmail);

// New minimalistic email templates with 3D house graphics
router.get('/email-templates/preview/:templateType', logAdminAction('PREVIEW_TEMPLATE'), previewMinimalisticTemplate);
router.post('/email-templates/preview/:templateType', logAdminAction('PREVIEW_TEMPLATE'), previewMinimalisticTemplate);

// ===== Testimonials =====
router.get('/testimonials', logAdminAction('VIEW_TESTIMONIALS'), listTestimonialsAdmin);
router.patch('/testimonials/:id', logAdminAction('UPDATE_TESTIMONIAL'), updateTestimonialAdmin);
router.delete('/testimonials/:id', logAdminAction('DELETE_TESTIMONIAL'), deleteTestimonialAdmin);

// ===== News and articles (modules/content) =====
// GET/POST/DELETE /news…, GET/POST/PATCH/DELETE /articles…, POST /articles/upload-image
router.use(adminContentRouter);

// ===== Home page: villa destinations =====
router.get('/villa-destinations', logAdminAction('VIEW_VILLA_DESTINATIONS'), listVillaDestinationsAdmin);
router.post('/villa-destinations', logAdminAction('CREATE_VILLA_DESTINATION'), createVillaDestination);
router.patch('/villa-destinations/:id', logAdminAction('UPDATE_VILLA_DESTINATION'), updateVillaDestination);
router.delete('/villa-destinations/:id', logAdminAction('DELETE_VILLA_DESTINATION'), deleteVillaDestination);
router.post('/villa-destinations/import-defaults', logAdminAction('IMPORT_VILLA_DESTINATIONS'), importDefaultVillaDestinations);
router.post('/villa-destinations/upload-image', logAdminAction('UPLOAD_VILLA_DESTINATION_IMAGE'), destinationImageUpload.single('image'), uploadVillaDestinationImage);

// ===== Home page: city gallery =====
router.get('/city-showcase', logAdminAction('VIEW_CITY_SHOWCASE'), listCityShowcaseAdmin);
router.post('/city-showcase', logAdminAction('CREATE_CITY_SHOWCASE'), createCityShowcase);
router.patch('/city-showcase/:id', logAdminAction('UPDATE_CITY_SHOWCASE'), updateCityShowcase);
router.delete('/city-showcase/:id', logAdminAction('DELETE_CITY_SHOWCASE'), deleteCityShowcase);
router.post('/city-showcase/import-cities', logAdminAction('IMPORT_CITY_SHOWCASE'), importCityShowcase);
router.post('/city-showcase/upload-image', logAdminAction('UPLOAD_CITY_SHOWCASE_IMAGE'), cityShowcaseImageUpload.single('image'), uploadCityShowcaseImage);

// ===== City photos and city names =====
router.get('/city-photos', logAdminAction('VIEW_CITY_PHOTOS'), listCityPhotos);
router.post('/city-photos/upload', logAdminAction('UPLOAD_CITY_PHOTO'), cityShowcaseImageUpload.single('image'), uploadCityPhoto);
router.put('/city-photos', logAdminAction('SET_CITY_PHOTO'), setCityPhoto);
router.delete('/city-photos', logAdminAction('CLEAR_CITY_PHOTO'), clearCityPhoto);
router.get('/cities', logAdminAction('VIEW_CITY_DIRECTORY'), listCityDirectory);
router.post('/cities', logAdminAction('ENSURE_CITY_DIRECTORY_ENTRY'), ensureCityDirectoryEntry);

export default router;
