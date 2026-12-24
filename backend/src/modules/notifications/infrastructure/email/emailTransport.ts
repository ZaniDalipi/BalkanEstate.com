import nodemailer from 'nodemailer';
import { Resend } from 'resend';
import { emailLogger } from '../../../../infrastructure/logging/logger';
import { DEFAULT_EMAIL_PREFERENCES, IEmailPreferences, User } from '../../../users/models';
import { escapeHtml, isValidEmail } from '../../domain/emailHtml';
import { CITY_MARKET_DIGEST_EMAIL_TYPE } from '../../domain/emailTypes';
import { getSiteSettingsForEmail } from '../emailTemplateRenderer';
import type { EmailCategory, EmailConfig } from '../../domain/emailData';

type EmailProvider = 'resend' | 'smtp' | 'none';

// Default "from" addresses for each category
const DEFAULT_EMAIL_ADDRESSES: Record<EmailCategory, string> = {
  noreply: 'BalkanEstateAI <noreply@balkanestateai.com>',
  alerts: 'BalkanEstateAI Alerts <alerts@balkanestateai.com>',
  support: 'BalkanEstateAI Support <support@balkanestateai.com>',
  inquiries: 'BalkanEstateAI <inquiries@balkanestateai.com>',
};

// Minimum gap between consecutive email sends (ms). Default 5 minutes.
const EMAIL_SEND_INTERVAL_MS = parseInt(process.env.EMAIL_SEND_INTERVAL_MS ?? '300000', 10);

/**
 * Sends email (Resend, else SMTP) one at a time, and holds the page shell,
 * branding and unsubscribe footer every email shares.
 */
export class EmailTransport {
  private transporter: nodemailer.Transporter | null = null;
  private resend: Resend | null = null;
  private provider: EmailProvider = 'none';
  readonly fromEmails: Record<EmailCategory, string>;

  // Simple in-memory send queue to avoid hitting provider rate limits
  private sendQueue: Array<{ config: EmailConfig; resolve: () => void; reject: (err: unknown) => void }> = [];

  private queueRunning = false;
  private lastSentAt = 0; // timestamp of last successful/attempted send
  private readonly MIN_SEND_GAP_MS = 1000; // 1 s between sends — safely under Resend's 2 req/s limit

  constructor() {
    // Initialize from addresses (can be overridden via env vars)
    this.fromEmails = {
      noreply: process.env.EMAIL_FROM_NOREPLY || DEFAULT_EMAIL_ADDRESSES.noreply,
      alerts: process.env.EMAIL_FROM_ALERTS || DEFAULT_EMAIL_ADDRESSES.alerts,
      support: process.env.EMAIL_FROM_SUPPORT || DEFAULT_EMAIL_ADDRESSES.support,
      inquiries: process.env.EMAIL_FROM_INQUIRIES || DEFAULT_EMAIL_ADDRESSES.inquiries,
    };

    // Priority: Resend > SMTP > None
    if (process.env.RESEND_API_KEY) {
      this.resend = new Resend(process.env.RESEND_API_KEY);
      this.provider = 'resend';
      emailLogger.info('✉️ Email service configured with Resend');
      emailLogger.info('   Email addresses:');
      emailLogger.info(`     noreply: ${this.fromEmails.noreply}`);
      emailLogger.info(`     alerts: ${this.fromEmails.alerts}`);
      emailLogger.info(`     support: ${this.fromEmails.support}`);
      emailLogger.info(`     inquiries: ${this.fromEmails.inquiries}`);
    } else if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      this.provider = 'smtp';
      emailLogger.info('✉️ Email service configured with SMTP');
    } else {
      emailLogger.warn('⚠️ Email service not configured. Set RESEND_API_KEY or SMTP credentials.');
      emailLogger.warn('   Get a free Resend API key at: https://resend.com');
    }
  }

  /**
   * Get company branding from SiteSettings (cached).
   * All email methods should use this instead of hardcoding company names.
   */
  async getBranding(): Promise<{
    name: string;
    nameFormatted: string;
    namePlain: string;
    frontendUrl: string;
    supportEmail: string;
  }> {
    const s = await getSiteSettingsForEmail();
    const name = s?.companyName || 'BalkanEstateAI';
    const nameFormatted = s?.companyNameFormatted || 'BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span>';
    // Plain text version with Unicode superscript for email subjects/text
    const namePlain = name.includes('AI') ? name.replace('AI', '\u1d2c\u1d35') : `${name}\u1d2c\u1d35`;
    return {
      name,
      nameFormatted,
      namePlain,
      frontendUrl: s?.frontendUrl || process.env.FRONTEND_URL || 'https://balkanestateai.com',
      supportEmail: s?.supportEmail || 'support@balkanestateai.com',
    };
  }

  /**
   * Get the appropriate "from" address for an email category
   */
  getFromAddress(category: EmailCategory = 'noreply'): string {
    return this.fromEmails[category];
  }

  /**
   * Background queue processor — sends one email at a time with a
   * EMAIL_SEND_INTERVAL_MS gap (default 5 min) to stay under provider rate limits.
   */
  private async processQueue(): Promise<void> {
    if (this.queueRunning) return;
    this.queueRunning = true;
    while (this.sendQueue.length > 0) {
      // Always enforce minimum gap since last send (even when queue had only one item)
      const sinceLastSend = Date.now() - this.lastSentAt;
      const minWait = Math.max(0, this.MIN_SEND_GAP_MS - sinceLastSend);
      if (minWait > 0) {
        await new Promise(r => setTimeout(r, minWait));
      }

      const item = this.sendQueue.shift()!;
      this.lastSentAt = Date.now();
      try {
        await this.dispatchEmail(item.config);
        item.resolve();
      } catch (err) {
        item.reject(err);
      }

      // Extra breathing room between batched items (e.g. bulk campaigns)
      if (this.sendQueue.length > 0) {
        await new Promise(r => setTimeout(r, EMAIL_SEND_INTERVAL_MS));
      }
    }
    this.queueRunning = false;
  }

  /**
   * Enqueue an email. Returns a promise that resolves once the email is sent.
   */
  /**
   * Whether an email provider (Resend or SMTP) is configured.
   * When false, emails are logged but never actually delivered.
   */
  get isConfigured(): boolean {
    return this.provider !== 'none';
  }

  async sendEmail(config: EmailConfig): Promise<void> {
    return new Promise((resolve, reject) => {
      this.sendQueue.push({ config, resolve, reject });
      this.processQueue().catch(err => emailLogger.error('Queue processor error:', err));
    });
  }

  /**
   * Send an email immediately, bypassing the rate-limited queue.
   * Use for admin test emails where the user is waiting for a response.
   */
  async sendEmailDirect(config: EmailConfig): Promise<void> {
    return this.dispatchEmail(config);
  }

  /**
   * Actually dispatch the email through the configured provider.
   */
  private async dispatchEmail(config: EmailConfig): Promise<void> {
    // Validate email address
    if (!isValidEmail(config.to)) {
      emailLogger.error(`❌ Invalid email address: ${config.to}`);
      throw new Error('Invalid email address format');
    }

    // Get the appropriate "from" address based on category
    const fromAddress = this.getFromAddress(config.category || 'noreply');

    // Skip email sending if not configured
    if (this.provider === 'none') {
      emailLogger.info('📧 [DEV MODE] Email skipped (no email provider configured):');
      emailLogger.info(`   From: ${fromAddress}`);
      emailLogger.info(`   To: ${config.to}`);
      emailLogger.info(`   Subject: ${config.subject}`);
      return;
    }

    try {
      if (this.provider === 'resend' && this.resend) {
        const { error } = await this.resend.emails.send({
          from: fromAddress,
          to: config.to,
          subject: config.subject,
          html: config.html,
          text: config.text,
        });
        if (error) {
          throw new Error(error.message);
        }
      } else if (this.provider === 'smtp' && this.transporter) {
        await this.transporter.sendMail({
          from: fromAddress,
          to: config.to,
          subject: config.subject,
          html: config.html,
          text: config.text || '',
        });
      }
      emailLogger.info(`✅ Email sent (${config.category || 'noreply'}) to ${config.to}: ${config.subject}`);
    } catch (error) {
      emailLogger.error('❌ Email sending failed:', error);
      throw error;
    }
  }

  /**
   * Wrap inner email content with a full HTML document that includes
   * dark-mode support via @media (prefers-color-scheme: dark).
   *
   * Inline styles use light-theme colors; the CSS block overrides them
   * for clients that support prefers-color-scheme.
   *
   * Classes used in templates:
   *   .ec-body      – outer body background
   *   .ec-card      – main card container
   *   .ec-header    – gradient header bar
   *   .ec-text      – primary text
   *   .ec-text-muted – secondary / muted text
   *   .ec-footer    – footer section
   *   .ec-link      – accent-colored links
   *   .ec-cta       – call-to-action button
   *   .ec-border    – bordered elements
   *   .ec-stat-card – stat cards with light backgrounds
   */
  wrapEmailHtml(innerContent: string, preheaderText?: string): string {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <style>
    /* Light mode: black text for body content (only block elements; span/strong inherit from parent) */
    .ec-card p, .ec-card li, .ec-card td, .ec-card h1, .ec-card h2, .ec-card h3,
    .ec-card ul, .ec-card ol,
    .ec-text, .ec-text-muted,
    .ec-footer p, .ec-footer span, .ec-footer div,
    .ec-stat-card div,
    .ec-highlight p, .ec-highlight li, .ec-highlight h3,
    .ec-highlight ul, .ec-highlight td { color: #000000 !important; }
    .ec-footer a, .ec-card a { color: #000000 !important; }
    /* Preserve white text on colored header and CTA button */
    .ec-header, .ec-header h1, .ec-header p, .ec-header span, .ec-header div { color: #ffffff !important; }
    /* CTA text must outrank the .ec-card a rule (0-1-1), so the button selectors
       are qualified: .ec-cta alone (0-1-0) loses and a blue button renders black. */
    .ec-cta, .ec-cta a, .ec-cta center, .ec-cta *,
    .ec-card a.ec-cta, .ec-card .ec-cta a, .ec-card .ec-cta * { color: #ffffff !important; }
    /* Dark mode (device preference): white text */
    @media (prefers-color-scheme: dark) {
      .ec-body { background-color: #111827 !important; color: #ffffff !important; }
      .ec-card { background-color: #1f2937 !important; color: #ffffff !important; }
      .ec-card p, .ec-card li, .ec-card td, .ec-card h1, .ec-card h2, .ec-card h3,
      .ec-card span, .ec-card div, .ec-card ul, .ec-card ol, .ec-card strong { color: #ffffff !important; }
      .ec-header, .ec-header h1, .ec-header p, .ec-header span { color: #ffffff !important; }
      .ec-header { background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%) !important; }
      .ec-text { color: #ffffff !important; }
      .ec-text-muted { color: #ffffff !important; }
      .ec-footer { background-color: #111827 !important; border-color: #374151 !important; color: #ffffff !important; }
      .ec-footer p, .ec-footer a, .ec-footer span, .ec-footer div { color: #ffffff !important; }
      .ec-link { color: #60a5fa !important; }
      .ec-card a { color: #60a5fa !important; }
      .ec-cta, .ec-cta a, .ec-cta center, .ec-cta *,
      .ec-card a.ec-cta, .ec-card .ec-cta a, .ec-card .ec-cta * { color: #ffffff !important; }
      .ec-border { border-color: #374151 !important; }
      .ec-stat-card { background-color: #374151 !important; }
      .ec-stat-card div, .ec-stat-card span { color: #ffffff !important; }
      .ec-highlight { background-color: #374151 !important; border-color: #4b5563 !important; }
      .ec-highlight p, .ec-highlight li, .ec-highlight h3, .ec-highlight span, .ec-highlight ul,
      .ec-highlight div, .ec-highlight td, .ec-highlight strong { color: #ffffff !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f3f4f6;-webkit-font-smoothing:antialiased;" class="ec-body">
  ${preheaderText ? `<div style="display:none;max-height:0;overflow:hidden;">${preheaderText}</div>` : ''}
  ${innerContent}
</body>
</html>`;
  }

  /**
   * Fetch unsubscribe token for a user by email
   * Also checks if user has opted out of specific email type
   */
  async getUnsubscribeInfo(email: string, emailType: string = 'all'): Promise<{
    token: string | undefined;
    canSend: boolean;
  }> {
    try {
      const user = await User.findOne({ email: email.toLowerCase() }).select('unsubscribeToken emailPreferences');
      if (!user) {
        return { token: undefined, canSend: true }; // Non-registered users still get emails
      }

      // Check if user has opted out of this email type
      const preferences: IEmailPreferences = user.emailPreferences || { ...DEFAULT_EMAIL_PREFERENCES };

      // Map email types to preference keys
      const typeToPreference: Record<string, keyof IEmailPreferences> = {
        weeklyStats: 'weeklyStats',
        propertyAlerts: 'propertyAlerts',
        priceDrops: 'priceDrops',
        messages: 'messages',
        marketing: 'marketing',
        [CITY_MARKET_DIGEST_EMAIL_TYPE]: CITY_MARKET_DIGEST_EMAIL_TYPE,
        transactional: 'transactional',
        all: 'transactional', // 'all' only blocked if transactional is blocked (shouldn't happen)
      };

      const preferenceKey = typeToPreference[emailType] || 'transactional';
      const canSend = preferences[preferenceKey] !== false;

      return { token: user.unsubscribeToken, canSend };
    } catch (error) {
      emailLogger.error('Error fetching unsubscribe info:', error);
      return { token: undefined, canSend: true }; // Default to sending on error
    }
  }

  /**
   * Generate email footer with unsubscribe link
   * @param unsubscribeToken - User's unique unsubscribe token
   * @param emailType - Type of email for specific unsubscribe (weeklyStats, propertyAlerts, priceDrops, messages, marketing)
   * @param reason - Reason shown to user why they're receiving this email
   */
  generateEmailFooter(
    unsubscribeToken: string | undefined,
    emailType: string = 'all',
    reason: string = '',
    branding?: { nameFormatted: string; frontendUrl: string },
  ): string {
    const frontendUrl = branding?.frontendUrl || process.env.FRONTEND_URL || 'https://balkanestateai.com';
    const backendUrl = process.env.BACKEND_URL || 'https://api.balkanestateai.com';
    const companyNameFormatted = branding?.nameFormatted || 'BalkanEstate<span style="font-size:0.7em;vertical-align:super;line-height:0;">AI</span>';
    const year = new Date().getFullYear();

    const unsubscribeUrl = unsubscribeToken
      ? `${backendUrl}/api/auth/unsubscribe?token=${unsubscribeToken}&type=${emailType}`
      : `${frontendUrl}/account/notifications`;

    const unsubscribeAllUrl = unsubscribeToken
      ? `${backendUrl}/api/auth/unsubscribe?token=${unsubscribeToken}&type=all`
      : `${frontendUrl}/account/notifications`;

    return `
    <!-- Footer -->
    <div style="background: #f9fafb; padding: 24px; text-align: center; border-top: 1px solid #e5e7eb;" class="ec-footer">
      ${reason ? `<p style="color: #6b7280; font-size: 12px; margin: 0 0 12px 0;" class="ec-text-muted">${escapeHtml(reason)}</p>` : ''}
      <p style="color: #9ca3af; font-size: 11px; margin: 0 0 8px 0;" class="ec-text-muted">
        <a href="${unsubscribeUrl}" style="color: #9ca3af; text-decoration: underline;" class="ec-text-muted">Unsubscribe from these emails</a>
        ${emailType !== 'all' ? ` · <a href="${unsubscribeAllUrl}" style="color: #9ca3af; text-decoration: underline;" class="ec-text-muted">Unsubscribe from all</a>` : ''}
        · <a href="${frontendUrl}/account/notifications" style="color: #9ca3af; text-decoration: underline;" class="ec-text-muted">Manage preferences</a>
      </p>
      <p style="color: #9ca3af; font-size: 11px; margin: 8px 0 0 0;" class="ec-text-muted">
        © ${year} ${companyNameFormatted}. All rights reserved.
      </p>
    </div>`;
  }
}
