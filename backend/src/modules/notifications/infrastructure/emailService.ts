import { EmailTransport } from './email/emailTransport';
import * as accountEmails from './email/accountEmails';
import * as agencyMemberEmails from './email/agencyMemberEmails';
import * as agentInquiryEmail from './email/agentInquiryEmail';
import * as cityMarketDigestEmail from './email/cityMarketDigestEmail';
import * as couponEmails from './email/couponEmails';
import * as enterpriseWelcomeEmail from './email/enterpriseWelcomeEmail';
import * as featuredPlacementEmails from './email/featuredPlacementEmails';
import * as licenseEmail from './email/licenseEmail';
import * as listingsDigestEmail from './email/listingsDigestEmail';
import * as messageEmails from './email/messageEmails';
import * as monthlyCouponEmail from './email/monthlyCouponEmail';
import * as paymentEmails from './email/paymentEmails';
import * as priceDropEmail from './email/priceDropEmail';
import * as proWelcomeEmail from './email/proWelcomeEmail';
import * as propertyAlertEmail from './email/propertyAlertEmail';
import * as savedSearchPriceDropEmail from './email/savedSearchPriceDropEmail';
import * as subscriptionEndEmails from './email/subscriptionEndEmails';
import * as subscriptionReminderEmails from './email/subscriptionReminderEmails';
import * as viewingAnswerEmails from './email/viewingAnswerEmails';
import * as viewingRequestEmails from './email/viewingRequestEmails';
import * as weeklyStatsEmails from './email/weeklyStatsEmails';
import * as welcomeEmail from './email/welcomeEmail';

export type {
  AgencyWeeklyStatsData,
  CityMarketDigestCity,
  CityMarketDigestParams,
  CityMarketDigestSendOutcome,
  EmailCategory,
  MarketTrendLabel,
  NewMessageParams,
  WeeklyStatsData,
} from '../domain/emailData';

/** Every email the product sends. Each one is written in its own file under ./email. */
class EmailService extends EmailTransport {
  sendWeeklyStats = weeklyStatsEmails.sendWeeklyStats;
  sendAgencyWeeklyStats = weeklyStatsEmails.sendAgencyWeeklyStats;
  sendNewMessageNotification = messageEmails.sendNewMessageNotification;
  sendListingRequestEmail = messageEmails.sendListingRequestEmail;
  sendAgentInquiry = agentInquiryEmail.sendAgentInquiry;
  sendWelcomeCoupon = featuredPlacementEmails.sendWelcomeCoupon;
  sendExpiryReminder = featuredPlacementEmails.sendExpiryReminder;
  sendSubscriptionConfirmation = featuredPlacementEmails.sendSubscriptionConfirmation;
  sendPropertyAlert = propertyAlertEmail.sendPropertyAlert;
  sendNewListingsDigest = listingsDigestEmail.sendNewListingsDigest;
  sendPriceDropAlert = priceDropEmail.sendPriceDropAlert;
  sendSavedSearchPriceDropAlert = savedSearchPriceDropEmail.sendSavedSearchPriceDropAlert;
  sendCityMarketUpdateDigest = cityMarketDigestEmail.sendCityMarketUpdateDigest;
  sendSubscriptionRenewalReminder = subscriptionReminderEmails.sendSubscriptionRenewalReminder;
  sendAutoRenewalReminder = subscriptionReminderEmails.sendAutoRenewalReminder;
  sendRenewalReminderEmail = subscriptionReminderEmails.sendRenewalReminderEmail;
  sendSubscriptionCancelled = subscriptionEndEmails.sendSubscriptionCancelled;
  sendSubscriptionExpired = subscriptionEndEmails.sendSubscriptionExpired;
  sendSubscriptionExpiringSoon = subscriptionEndEmails.sendSubscriptionExpiringSoon;
  sendPaymentConfirmation = paymentEmails.sendPaymentConfirmation;
  sendSubscriptionInvoice = paymentEmails.sendSubscriptionInvoice;
  sendRefundNotification = paymentEmails.sendRefundNotification;
  sendPasswordResetEmail = accountEmails.sendPasswordResetEmail;
  sendEmailVerification = accountEmails.sendEmailVerification;
  sendWelcomeEmail = welcomeEmail.sendWelcomeEmail;
  sendLicenseRejectionEmail = licenseEmail.sendLicenseRejectionEmail;
  sendMonthlyCouponEmail = monthlyCouponEmail.sendMonthlyCouponEmail;
  sendAgentRegistrationCouponsEmail = couponEmails.sendAgentRegistrationCouponsEmail;
  sendPromotionCouponsEmail = couponEmails.sendPromotionCouponsEmail;
  sendEnterpriseWelcomeEmail = enterpriseWelcomeEmail.sendEnterpriseWelcomeEmail;
  sendProSubscriptionWelcomeEmail = proWelcomeEmail.sendProSubscriptionWelcomeEmail;
  sendAgentJoinedAgencyEmail = agencyMemberEmails.sendAgentJoinedAgencyEmail;
  sendAgencyNewMemberEmail = agencyMemberEmails.sendAgencyNewMemberEmail;
  sendViewingConfirmation = viewingRequestEmails.sendViewingConfirmation;
  sendViewingNotification = viewingRequestEmails.sendViewingNotification;
  sendViewingApproved = viewingAnswerEmails.sendViewingApproved;
  sendViewingRejected = viewingAnswerEmails.sendViewingRejected;
}

const emailServiceInstance = new EmailService();
export default emailServiceInstance;

export const sendEmail = emailServiceInstance.sendEmail.bind(emailServiceInstance);
export const sendNewMessageNotification = emailServiceInstance.sendNewMessageNotification.bind(emailServiceInstance);
export const sendWeeklyStats = emailServiceInstance.sendWeeklyStats.bind(emailServiceInstance);
export const sendAgencyWeeklyStats = emailServiceInstance.sendAgencyWeeklyStats.bind(emailServiceInstance);
export const sendPropertyAlert = emailServiceInstance.sendPropertyAlert.bind(emailServiceInstance);
export const sendNewListingsDigest = emailServiceInstance.sendNewListingsDigest.bind(emailServiceInstance);
export const sendPriceDropAlert = emailServiceInstance.sendPriceDropAlert.bind(emailServiceInstance);
export const sendSavedSearchPriceDropAlert = emailServiceInstance.sendSavedSearchPriceDropAlert.bind(emailServiceInstance);
export const sendAgentInquiry = emailServiceInstance.sendAgentInquiry.bind(emailServiceInstance);
export const sendPasswordResetEmail = emailServiceInstance.sendPasswordResetEmail.bind(emailServiceInstance);
export const sendEmailVerification = emailServiceInstance.sendEmailVerification.bind(emailServiceInstance);
export const sendWelcomeEmail = emailServiceInstance.sendWelcomeEmail.bind(emailServiceInstance);
export const getFromAddress = emailServiceInstance.getFromAddress.bind(emailServiceInstance);
export const sendMonthlyCouponEmail = emailServiceInstance.sendMonthlyCouponEmail.bind(emailServiceInstance);
export const sendAgentRegistrationCouponsEmail = emailServiceInstance.sendAgentRegistrationCouponsEmail.bind(emailServiceInstance);
export const sendEnterpriseWelcomeEmail = emailServiceInstance.sendEnterpriseWelcomeEmail.bind(emailServiceInstance);
export const sendAgentJoinedAgencyEmail = emailServiceInstance.sendAgentJoinedAgencyEmail.bind(emailServiceInstance);
export const sendAgencyNewMemberEmail = emailServiceInstance.sendAgencyNewMemberEmail.bind(emailServiceInstance);
export const sendViewingConfirmation = emailServiceInstance.sendViewingConfirmation.bind(emailServiceInstance);
export const sendViewingNotification = emailServiceInstance.sendViewingNotification.bind(emailServiceInstance);
export const sendViewingApproved = emailServiceInstance.sendViewingApproved.bind(emailServiceInstance);
export const sendViewingRejected = emailServiceInstance.sendViewingRejected.bind(emailServiceInstance);
export const sendSubscriptionInvoice = emailServiceInstance.sendSubscriptionInvoice.bind(emailServiceInstance);
export const sendPaymentConfirmation = emailServiceInstance.sendPaymentConfirmation.bind(emailServiceInstance);
export const sendPromotionCouponsEmail = emailServiceInstance.sendPromotionCouponsEmail.bind(emailServiceInstance);
export const sendProSubscriptionWelcomeEmail = emailServiceInstance.sendProSubscriptionWelcomeEmail.bind(emailServiceInstance);
export const sendLicenseRejectionEmail = emailServiceInstance.sendLicenseRejectionEmail.bind(emailServiceInstance);
export const sendSubscriptionExpired = emailServiceInstance.sendSubscriptionExpired.bind(emailServiceInstance);
export const sendSubscriptionExpiringSoon = emailServiceInstance.sendSubscriptionExpiringSoon.bind(emailServiceInstance);
export const sendListingRequestEmail = emailServiceInstance.sendListingRequestEmail.bind(emailServiceInstance);
export const sendRenewalReminderEmail = emailServiceInstance.sendRenewalReminderEmail.bind(emailServiceInstance);
