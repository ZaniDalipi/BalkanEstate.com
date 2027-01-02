import { escapeHtml } from '../../domain/emailHtml';
import { getActiveEmailConfig, renderEmailWithSiteSettings } from '../emailTemplateRenderer';
import type { EmailTransport } from './emailTransport';

/**
 * Send payment confirmation email
 */
export async function sendPaymentConfirmation(this: EmailTransport, email: string, userName: string, details: {
  planName: string;
  amount: number;
  currency: string;
  expiresAt: Date;
  transactionId?: string;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('payment-confirmation');
  if (config) {
    const variables: Record<string, string> = {
      userName:      escapeHtml(userName) || 'there',
      planName:      escapeHtml(details.planName),
      description:   `${escapeHtml(details.planName)} Subscription`,
      amount:        `${details.currency}${details.amount.toFixed(2)}`,
      paymentDate:   new Date().toLocaleDateString(),
      expiresAt:     details.expiresAt.toLocaleDateString(),
      transactionId: escapeHtml(details.transactionId) || '',
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // Fallback: inline HTML
  const html = this.wrapEmailHtml(`
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff;" class="ec-card">
          <h1 style="color: #16a34a;" class="ec-text">Payment Confirmed!</h1>
          <p class="ec-text">Hi ${escapeHtml(userName)},</p>
          <p class="ec-text">Thank you for your payment. Your subscription is now active.</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;" class="ec-highlight">
            <h3 style="margin-top: 0;" class="ec-text">Payment Details</h3>
            <p class="ec-text"><strong>Plan:</strong> ${escapeHtml(details.planName)}</p>
            <p class="ec-text"><strong>Amount:</strong> ${escapeHtml(details.currency)}${details.amount.toFixed(2)}</p>
            <p class="ec-text"><strong>Valid Until:</strong> ${details.expiresAt.toLocaleDateString()}</p>
            ${details.transactionId ? `<p class="ec-text"><strong>Transaction ID:</strong> ${escapeHtml(details.transactionId)}</p>` : ''}
          </div>
          <p class="ec-text">You now have access to all premium features. Enjoy!</p>
          <p style="margin-top: 20px;">
            <a href="${frontendUrl}/account" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; display: inline-block;" class="ec-cta">Go to My Account</a>
          </p>
      </div>
    `);
  await this.sendEmail({
    to: email,
    subject: `Payment confirmed - ${details.planName} subscription active`,
    html,
    text: `Payment confirmed! ${details.planName} subscription active until ${details.expiresAt.toLocaleDateString()}. Amount: ${details.currency}${details.amount.toFixed(2)}`,
  });
}

/**
 * Send subscription invoice with full details including auto-renewal info
 */
export async function sendSubscriptionInvoice(this: EmailTransport, email: string, userName: string, details: {
  planName: string;
  amount: number;
  currency: string;
  billingPeriod: string;
  orderId: string;
  subscriptionStartDate: Date;
  nextBillingDate: Date;
  autoRenewing: boolean;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';
  const currencySymbol = details.currency === 'EUR' ? '€' : details.currency;
  const billingText = details.billingPeriod === 'yearly' ? 'year' : 'month';
  const renewalDate = new Date(details.nextBillingDate);

  // Try admin-editable template first
  const config = await getActiveEmailConfig('subscription-invoice');
  if (config) {
    const variables: Record<string, string> = {
      userName:        escapeHtml(userName) || 'there',
      planName:        escapeHtml(details.planName),
      amount:          `${currencySymbol}${details.amount.toFixed(2)}`,
      billingPeriod:   billingText,
      orderId:         escapeHtml(details.orderId),
      startDate:       details.subscriptionStartDate.toLocaleDateString(),
      nextBillingDate: renewalDate.toLocaleDateString(),
      autoRenewStatus: details.autoRenewing ? 'On' : 'Off',
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // Fallback: inline HTML
  const html = this.wrapEmailHtml(`
          <div style="max-width: 600px; margin: 0 auto; background-color: white; border-radius: 12px; padding: 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);" class="ec-card">
            <!-- Header -->
            <div style="text-align: center; margin-bottom: 30px;">
              <h1 style="color: #16a34a; margin-bottom: 10px;" class="ec-text">Invoice & Receipt</h1>
              <p style="color: #6b7280; font-size: 14px;" class="ec-text-muted">Thank you for subscribing to BalkanEstateAI</p>
            </div>

            <!-- Invoice Details Box -->
            <div style="background-color: #f3f4f6; padding: 24px; border-radius: 8px; margin: 20px 0;" class="ec-highlight">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 8px 0; color: #6b7280;" class="ec-text-muted">Invoice Number:</td>
                  <td style="padding: 8px 0; text-align: right; font-weight: bold;" class="ec-text">#${escapeHtml(details.orderId)}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #6b7280;" class="ec-text-muted">Plan:</td>
                  <td style="padding: 8px 0; text-align: right; font-weight: bold;" class="ec-text">${escapeHtml(details.planName)}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #6b7280;" class="ec-text-muted">Billing Period:</td>
                  <td style="padding: 8px 0; text-align: right;" class="ec-text">${details.billingPeriod === 'yearly' ? 'Annual' : 'Monthly'}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #6b7280;" class="ec-text-muted">Start Date:</td>
                  <td style="padding: 8px 0; text-align: right;" class="ec-text">${details.subscriptionStartDate.toLocaleDateString()}</td>
                </tr>
                <tr style="border-top: 2px solid #e5e7eb;" class="ec-border">
                  <td style="padding: 16px 0 8px 0; color: #111827; font-weight: bold; font-size: 18px;" class="ec-text">Amount Paid:</td>
                  <td style="padding: 16px 0 8px 0; text-align: right; font-weight: bold; font-size: 18px; color: #16a34a;">${currencySymbol}${details.amount.toFixed(2)}</td>
                </tr>
              </table>
            </div>

            <!-- Auto-Renewal Notice -->
            ${details.autoRenewing ? `
            <div style="background-color: #eff6ff; border: 1px solid #bfdbfe; padding: 16px; border-radius: 8px; margin: 20px 0;" class="ec-highlight">
              <h3 style="color: #1e40af; margin-top: 0; font-size: 14px;" class="ec-text">Auto-Renewal Information</h3>
              <p style="color: #1e3a8a; font-size: 13px; margin-bottom: 8px;" class="ec-text">
                Your subscription will automatically renew on <strong>${renewalDate.toLocaleDateString()}</strong>.
              </p>
              <ul style="color: #1e3a8a; font-size: 12px; margin: 0; padding-left: 20px;" class="ec-text">
                <li>You will be charged <strong>${currencySymbol}${details.amount.toFixed(2)}/${billingText}</strong></li>
                <li>We'll send you a reminder email 7 days before renewal</li>
                <li>You can cancel anytime from your account settings</li>
              </ul>
            </div>
            ` : `
            <div style="background-color: #fef3c7; border: 1px solid #fcd34d; padding: 16px; border-radius: 8px; margin: 20px 0;" class="ec-highlight">
              <p style="color: #92400e; font-size: 13px; margin: 0;" class="ec-text">
                Your subscription is set to expire on <strong>${renewalDate.toLocaleDateString()}</strong>.
                Visit your account to enable auto-renewal if you'd like to continue your subscription.
              </p>
            </div>
            `}

            <!-- What's Included -->
            <div style="margin: 24px 0;">
              <h3 style="color: #111827; font-size: 16px; margin-bottom: 12px;" class="ec-text">What's Included:</h3>
              <ul style="color: #4b5563; font-size: 14px; line-height: 1.8;" class="ec-text">
                <li>Premium property listings</li>
                <li>Priority in search results</li>
                <li>Unlimited saved searches</li>
                <li>AI-powered property insights</li>
                <li>Advanced analytics dashboard</li>
                <li>Priority customer support</li>
              </ul>
            </div>

            <!-- CTA Button -->
            <div style="text-align: center; margin: 30px 0;">
              <a href="${frontendUrl}/account" style="background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;" class="ec-cta">Go to My Account</a>
            </div>

            <!-- Footer -->
            <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 20px; text-align: center;" class="ec-border">
              <p style="color: #9ca3af; font-size: 12px; margin-bottom: 8px;" class="ec-text-muted">
                This receipt was sent to ${email}
              </p>
              <p style="color: #9ca3af; font-size: 11px;" class="ec-text-muted">
                Questions? Contact us at <a href="mailto:support@balkanestateai.com" style="color: #2563eb;" class="ec-link">support@balkanestateai.com</a>
              </p>
              <p style="color: #9ca3af; font-size: 11px; margin-top: 12px;" class="ec-text-muted">
                BalkanEstateAI • Secure Payment Processing
              </p>
            </div>
          </div>
    `);

  await this.sendEmail({
    to: email,
    subject: `Invoice #${details.orderId} - ${details.planName} Subscription`,
    html,
    text: `Invoice #${details.orderId}\n\nThank you for subscribing to ${details.planName}!\n\nAmount: ${currencySymbol}${details.amount.toFixed(2)}\nBilling: ${details.billingPeriod}\n${details.autoRenewing ? `Next renewal: ${renewalDate.toLocaleDateString()}\n\nYour subscription will automatically renew. You'll receive a reminder 7 days before.` : `Expires: ${renewalDate.toLocaleDateString()}`}\n\nManage your subscription at ${frontendUrl}/account`,
  });
}

/**
 * Send refund notification
 */
export async function sendRefundNotification(this: EmailTransport, email: string, userName: string, details: {
  amount: number;
  currency: string;
  reason?: string;
  transactionId?: string;
}): Promise<void> {
  const frontendUrl = process.env.FRONTEND_URL || 'https://balkanestateai.com';

  // Try admin-editable template first
  const config = await getActiveEmailConfig('refund-notification');
  if (config) {
    const variables: Record<string, string> = {
      userName:               escapeHtml(userName) || 'there',
      amount:                 `${details.currency}${details.amount.toFixed(2)}`,
      reason:                 escapeHtml(details.reason) || '',
      originalTransactionId:  escapeHtml(details.transactionId) || '',
      transactionId:          escapeHtml(details.transactionId) || '',
      frontendUrl,
    };
    const { html, subject } = await renderEmailWithSiteSettings(config, variables);
    await this.sendEmail({ to: email, subject, html, category: config.fromCategory as any });
    return;
  }

  // Fallback: inline HTML
  const html = this.wrapEmailHtml(`
      <div style="max-width: 600px; margin: 0 auto; padding: 20px; background-color: #ffffff;" class="ec-card">
          <h1 style="color: #2563eb;" class="ec-text">Refund Processed</h1>
          <p class="ec-text">Hi ${escapeHtml(userName)},</p>
          <p class="ec-text">Your refund has been processed.</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;" class="ec-highlight">
            <h3 style="margin-top: 0;" class="ec-text">Refund Details</h3>
            <p class="ec-text"><strong>Amount:</strong> ${escapeHtml(details.currency)}${details.amount.toFixed(2)}</p>
            ${details.reason ? `<p class="ec-text"><strong>Reason:</strong> ${escapeHtml(details.reason)}</p>` : ''}
            ${details.transactionId ? `<p class="ec-text"><strong>Transaction ID:</strong> ${escapeHtml(details.transactionId)}</p>` : ''}
          </div>
          <p class="ec-text">The refund should appear in your account within 5-10 business days, depending on your payment method.</p>
          <p class="ec-text-muted">If you have any questions, please contact our support team.</p>
      </div>
    `);
  await this.sendEmail({
    to: email,
    subject: `Refund processed - ${details.currency}${details.amount.toFixed(2)}`,
    html,
    text: `Refund processed: ${details.currency}${details.amount.toFixed(2)}. Should appear in 5-10 business days.`,
  });
}
