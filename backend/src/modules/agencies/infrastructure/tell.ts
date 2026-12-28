import User from '../../../models/User';
import { createNotificationWithPush } from '../../../services/engagementService';
import { sendEmail } from '../../../services/emailService';
import { escapeHtml } from '../../../utils/escapeHtml';
import { agencyLogger } from '../../../utils/logger';
import type { Message } from '../domain/messages';

const SITE = (): string => process.env.FRONTEND_URL || 'https://balkanestateai.com';

const mail = ({ title, message, action }: Message, name: string) => ({
  subject: `${title} - Balkan Estate`,
  html: `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;line-height:1.6;color:#111827;max-width:600px;margin:0 auto;padding:20px">
    <h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(title)}</h1>
    <p>Hi ${escapeHtml(name)},</p>
    ${message.split('\n').map((line) => `<p>${escapeHtml(line)}</p>`).join('')}
    <p style="margin-top:24px"><a href="${SITE()}${action.url}" style="background:#0252CD;color:#fff;text-decoration:none;padding:12px 22px;border-radius:8px;display:inline-block">${escapeHtml(action.label)}</a></p>
    </body></html>`,
  text: `Hi ${name},\n\n${message}\n\n${action.label}: ${SITE()}${action.url}`,
});

/** On the site and by email. Never stops what it tells about. */
export const tell = async (userId: unknown, message: Message): Promise<void> => {
  const failed = (error: unknown) => agencyLogger.error(`Telling ${String(userId)} failed:`, error instanceof Error ? error.message : error);
  await createNotificationWithPush({
    userId: String(userId), type: message.type, title: message.title, message: message.message, icon: message.icon, priority: message.priority ?? 'high',
    data: { ...message.data, actionUrl: message.action.url, actionLabel: message.action.label },
  }).catch(failed);
  if (message.noEmail) return;
  const user = await User.findById(userId).select('email name').lean().catch(() => null);
  if (user?.email) await Promise.resolve(sendEmail({ to: user.email, ...mail(message, user.name || 'there') })).catch(failed);
};
