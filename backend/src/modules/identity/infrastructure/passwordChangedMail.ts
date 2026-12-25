import { sendEmail } from '../../../services/emailService';
import { escapeHtml } from '../../../utils/escapeHtml';

/** Tells the owner that the password changed, so an unwanted change is noticed. */
export const sendPasswordChangedMail = async ({ email, name }: { email: string; name: string }): Promise<void> => {
  const when = new Date().toUTCString();
  await sendEmail({
    to: email,
    subject: 'Password Changed Successfully - Balkan Estate',
    html: `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;line-height:1.6;color:#333;max-width:600px;margin:0 auto;padding:20px">
      <h1 style="background:#10b981;color:#fff;padding:20px;text-align:center;border-radius:8px 8px 0 0;margin:0">Password Changed Successfully</h1>
      <div style="background:#f9fafb;padding:30px;border-radius:0 0 8px 8px">
        <p>Hi ${escapeHtml(name)},</p>
        <p>The password of your Balkan Estate account was changed.</p>
        <p><strong>Date:</strong> ${when}</p>
        <div style="background:#fef3c7;padding:15px;border-radius:6px;border-left:4px solid #f59e0b">
          <p><strong>Didn't make this change?</strong></p>
          <p>Contact our support team immediately at support@balkanestateai.com</p>
        </div>
        <p>For your security, you have been logged out of all devices.</p>
      </div></body></html>`,
    text: `Hi ${name},\n\nThe password of your Balkan Estate account was changed on ${when}.\n\nIf you didn't make this change, contact support@balkanestateai.com immediately.`,
  });
};
