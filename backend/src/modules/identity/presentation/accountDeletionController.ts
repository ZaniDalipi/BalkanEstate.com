import { Request, Response } from 'express';
import { User, IUser } from '../../users/models';
import { Agent, Agency } from '../../agencies/models';
import { authLogger } from '../../../infrastructure/logging/logger';
import { endAllSessions } from '../application/sessions';
import { confirmPassword } from '../application/credentials';
import { answerAppError } from '../../../shared/http/coded';

// @desc    Delete user account permanently
// @route   POST /api/auth/delete-account
// @access  Private
export const deleteAccount = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { password } = req.body;
    const userId = String((req.user as IUser)._id);
    const user = await User.findById(userId).select('+password');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // For users with a password, require password confirmation
    if (user.password) {
      if (!password) {
        res.status(400).json({ message: 'Password is required to delete your account' });
        return;
      }
      await confirmPassword(user, password, req);
    }

    // If user owns an agency, prevent deletion (must delete agency first)
    if (user.agencyId) {
      const agency = await Agency.findById(user.agencyId);
      if (agency && String(agency.ownerId) === userId) {
        res.status(400).json({
          message: 'You must delete your agency before deleting your account. Please contact an administrator to delete your agency first.',
        });
        return;
      }
    }

    // Clean up related data
    const Property = (await import('../../properties/models')).Property;
    const Subscription = (await import('../../billing/models')).Subscription;
    const PromotionCoupon = (await import('../../billing/models')).PromotionCoupon;

    // Revoke all refresh tokens
    await endAllSessions(userId, 'account_deleted');

    // Cancel active subscriptions
    await Subscription.updateMany(
      { userId: user._id, status: { $in: ['active', 'trial'] } },
      { $set: { status: 'cancelled', cancelledAt: new Date() } }
    );

    // Expire user's promotion coupons
    await PromotionCoupon.updateMany(
      { generatedForUserId: user._id, status: 'active' },
      { $set: { status: 'expired' } }
    );

    // Remove user from any agency they're a member of (not owner - blocked above)
    if (user.agencyId) {
      await Agency.updateOne(
        { _id: user.agencyId },
        { $pull: { agents: user._id, members: user._id } }
      );
    }

    // Delete agent profile if exists
    if (user.agentId) {
      await Agent.findOneAndDelete({ agentId: user.agentId });
    }

    // Unlist user's properties (don't delete - keep data but mark as inactive)
    await Property.updateMany(
      { userId: user._id },
      { $set: { status: 'inactive', isActive: false } }
    );

    // Remove the avatar and verification documents from storage — personal
    // files must not outlive the account. Best-effort: a media failure is
    // logged and never blocks the deletion itself.
    try {
      const { deleteUserPersonalMedia } = await import('../../media');
      await deleteUserPersonalMedia(userId);
    } catch (mediaError) {
      authLogger.error('⚠️ Failed to delete personal media for closed account:', mediaError);
    }

    // Delete the user
    await User.findByIdAndDelete(userId);

    authLogger.info(`🗑️ Account deleted: ${userId}`);

    res.json({ message: 'Your account has been permanently deleted.' });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    authLogger.error('Error deleting account:', error);
    res.status(500).json({ message: 'Error deleting account' });
  }
};
