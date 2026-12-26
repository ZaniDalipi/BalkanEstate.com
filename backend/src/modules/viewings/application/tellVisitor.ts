import User from '../../../models/User';
import type { IViewing } from '../../../models/Viewing';
import { createNotificationWithPush } from '../../../services/engagementService';

type Answer = 'viewingApproved' | 'viewingDeclined' | 'viewingCancelled';

const TEXT: Record<Answer, { title: string; message: (listing: string, day: string, time: string) => string }> = {
  viewingApproved: { title: 'Viewing approved', message: (listing, day, time) => `Your viewing of ${listing} on ${day} at ${time} is confirmed.` },
  viewingDeclined: { title: 'Viewing declined', message: (listing, day, time) => `Your request to view ${listing} on ${day} at ${time} was declined.` },
  viewingCancelled: { title: 'Viewing cancelled', message: (listing, day, time) => `Your viewing of ${listing} on ${day} at ${time} was cancelled by the owner.` },
};

/** The visitor's account, also when they asked without signing in but proved that the address is theirs. */
const accountOf = async (viewing: IViewing): Promise<unknown> => {
  if (viewing.visitorId) return viewing.visitorId;
  return (await User.findOne({ email: viewing.visitorEmail, isEmailVerified: true }).select('_id').lean())?._id;
};

/** Tells the visitor in the app what came of their request. Without an account, the email has to do. */
export const tellVisitor = async (viewing: IViewing, before: IViewing['status'], listing: string): Promise<void> => {
  if (viewing.status !== 'confirmed' && viewing.status !== 'cancelled') return;
  const userId = await accountOf(viewing);
  if (!userId) return;

  const approved = viewing.status === 'confirmed';
  const answer: Answer = approved ? 'viewingApproved' : before === 'confirmed' ? 'viewingCancelled' : 'viewingDeclined';
  const day = viewing.date.toISOString().slice(0, 10);
  await createNotificationWithPush({
    userId: String(userId),
    type: approved ? 'viewing_approved' : 'viewing_declined',
    title: TEXT[answer].title,
    message: TEXT[answer].message(listing, day, viewing.timeSlot),
    icon: approved ? 'check-circle' : 'x-circle',
    priority: 'high',
    data: {
      // Shown in the reader's language; the text above is the English fallback.
      textKey: answer,
      textParams: { listing, date: day, time: viewing.timeSlot },
      propertyId: String(viewing.propertyId),
      viewingId: String(viewing._id),
      actionUrl: '/account/viewings?show=sent',
    },
  });
};
