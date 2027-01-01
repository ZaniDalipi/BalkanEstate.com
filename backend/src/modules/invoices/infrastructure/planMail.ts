import emailService from '../../../services/emailService';
import { paymentLogger } from '../../../utils/logger';
import { escapeHtml } from '../../../utils/escapeHtml';

/** What staff learn about an email they asked for. The invoice or code exists in every case and can be sent another way. */
export type Mailed = 'sent' | 'failed' | 'not_set_up' | 'not_asked';

export interface PlanMail {
  to: string;
  subject: string;
  /** Plain sentences, one paragraph each. */
  lines: string[];
  /** Written by staff for this person, shown first. */
  message?: string;
  code?: string;
  attachment?: { filename: string; content: Buffer };
}

const site = (): string => (process.env.FRONTEND_URL || 'https://balkanestateai.com').replace(/\/+$/, '');
/** Opens their plan page with the code already filled in; whoever is not signed in is asked to do that first. */
export const codeLink = (code: string): string => `${site()}/account/subscription?code=${encodeURIComponent(code)}`;

const paragraph = (text: string): string => `<p class="ec-text" style="line-height:1.6;">${escapeHtml(text).replace(/\n/g, '<br>')}</p>`;

const codeHtml = (code: string): string => `
  <div class="ec-highlight" style="background-color:#f3f4f6;padding:20px;border-radius:8px;margin:20px 0;text-align:center;">
    <p class="ec-text" style="margin:0 0 8px;">Your code</p>
    <p class="ec-text" style="margin:0;font-family:monospace;font-size:24px;font-weight:bold;letter-spacing:2px;">${escapeHtml(code)}</p>
  </div>
  <p style="text-align:center;"><a class="ec-cta" href="${escapeHtml(codeLink(code))}" style="display:inline-block;background-color:#2563eb;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">Start my plan</a></p>
  ${paragraph('Or sign in, open My Account, then Subscription, and enter the code there. It works once.')}`;

export const planMailHtml = ({ subject, lines, message, code }: PlanMail): string => emailService.wrapEmailHtml(`
  <div class="ec-card" style="max-width:600px;margin:0 auto;padding:24px;background-color:#ffffff;">
    <h1 class="ec-text" style="font-size:22px;">${escapeHtml(subject)}</h1>
    ${message ? paragraph(message) : ''}${lines.map(paragraph).join('')}${code ? codeHtml(code) : ''}
  </div>`);

export const planMailText = ({ lines, message, code }: PlanMail): string =>
  [message, ...lines, code && `Your code: ${code}`, code && codeLink(code)].filter(Boolean).join('\n\n');

/** Sent at once, so staff see whether it worked. */
export const sendPlanMail = async (mail: PlanMail): Promise<Mailed> => {
  if (!emailService.isConfigured) return 'not_set_up';
  try {
    await emailService.sendEmailDirect({
      to: mail.to, subject: mail.subject, html: planMailHtml(mail), text: planMailText(mail), category: 'support',
      attachments: mail.attachment && [{ ...mail.attachment, contentType: 'application/pdf' }],
    });
    return 'sent';
  } catch (error) {
    paymentLogger.error('Sending an invoice or a code failed:', error instanceof Error ? error.message : error);
    return 'failed';
  }
};
