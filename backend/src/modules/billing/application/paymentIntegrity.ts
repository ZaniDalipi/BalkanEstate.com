import mongoose from 'mongoose';
import { User } from '../../users/models';
import Subscription from '../infrastructure/models/Subscription';
import PaymentRecord from '../infrastructure/models/PaymentRecord';

/**
 * Verify payment integrity - ensures payment records match subscriptions
 */
export async function verifyPaymentIntegrity(
  userId: string | mongoose.Types.ObjectId
): Promise<{
  valid: boolean;
  issues: string[];
}> {
  const issues: string[] = [];

  try {
    const user = await User.findById(userId);
    if (!user) {
      issues.push('User not found');
      return { valid: false, issues };
    }

    // Check if user claims to be subscribed
    if (user.isSubscribed) {
      // Verify active subscription exists
      const subscription = await Subscription.findById(user.activeSubscriptionId);
      if (!subscription) {
        issues.push('User has isSubscribed=true but no active subscription found');
      }

      // Verify subscription is actually active
      if (subscription && !subscription.isActive()) {
        issues.push('User has isSubscribed=true but subscription is not active');
      }

      // Verify expiration date matches
      if (
        user.subscriptionExpiresAt &&
        subscription &&
        user.subscriptionExpiresAt.getTime() !== subscription.expirationDate.getTime()
      ) {
        issues.push('User expiration date does not match subscription expiration date');
      }

      // Verify at least one payment exists
      const paymentCount = await PaymentRecord.countDocuments({
        userId,
        subscriptionId: subscription?._id,
        status: 'completed',
      });

      if (paymentCount === 0) {
        issues.push('Active subscription found but no completed payments');
      }
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  } catch (error: any) {
    issues.push(`Verification error: ${error.message}`);
    return { valid: false, issues };
  }
}
