/** The platform-wide switches the admin settings screen edits. */
export interface SystemSettingsData {
  // General
  siteName: string;
  siteDescription: string;
  contactEmail: string;
  supportEmail: string;
  timezone: string;
  dateFormat: string;
  currency: string;
  // Email
  smtpHost: string;
  smtpPort: string;
  smtpSecure: boolean;
  emailFromName: string;
  emailFromAddress: string;
  // Security
  requireEmailVerification: boolean;
  requireAgentVerification: boolean;
  sessionTimeout: number;
  maxLoginAttempts: number;
  enableTwoFactor: boolean;
  adminVPNRequired: boolean;
  // Notifications
  notifyNewUser: boolean;
  notifyNewProperty: boolean;
  notifyNewInquiry: boolean;
  notifyAgentVerification: boolean;
  dailyDigest: boolean;
  weeklyReport: boolean;
  // Pricing
  defaultCurrency: string;
  enableDiscounts: boolean;
  enablePromotions: boolean;
  maxDiscountPercent: number;
  minListingPrice: number;
}
