import { sendEmail } from '../../../services/emailService';
import { authLogger } from '../../../utils/logger';
import { escapeHtml } from '../../../utils/escapeHtml';

/** Tells the owner about a change of their second step, so an unwanted one is noticed. Never makes the request wait. */

const MESSAGES = {
  enabled: 'Two-step sign-in was set up for your admin account. From now on, signing in needs a code from the authenticator app that was just connected.',
  recovery_code_used: 'A recovery code was used on your admin account. It cannot be used again.',
  removed: 'The authenticator app was removed from your admin account and all devices were signed out. The next sign-in asks to connect an app again.',
} as const;

export type SecondStepNews = keyof typeof MESSAGES;

export const sendSecondStepMail = ({ email, name }: { email: string; name: string }, news: SecondStepNews): void => {
  const when = new Date().toUTCString();
  const warning = "If this wasn't you, change your password now and tell another admin.";
  sendEmail({
    to: email,
    subject: 'Two-step sign-in of your admin account - Balkan Estate',
    html: `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px">
      <h1 style="font-size:20px">Two-step sign-in</h1>
      <p>Hi ${escapeHtml(name)},</p><p>${MESSAGES[news]}</p><p><strong>Date:</strong> ${when}</p>
      <p style="background:#fef3c7;padding:15px;border-radius:6px"><strong>${warning}</strong></p></body></html>`,
    text: `Hi ${name},\n\n${MESSAGES[news]}\nDate: ${when}\n\n${warning}`,
  }).catch((error: unknown) => authLogger.error('Sending a two-step sign-in mail failed:', error));
};
