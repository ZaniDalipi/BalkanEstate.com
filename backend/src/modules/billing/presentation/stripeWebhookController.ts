import { Request, Response } from 'express';
import Stripe from 'stripe';
import { User } from '../../users/models';
import Product from '../infrastructure/models/Product';
import Subscription from '../infrastructure/models/Subscription';
import PaymentRecord from '../infrastructure/models/PaymentRecord';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import { processSubscriptionPayment } from '../application/subscriptionPaymentService';
import { emailService } from '../../notifications';
import { stripe } from '../infrastructure/stripeClient';

/**
 * @desc    Handle Stripe webhook events
 * @route   POST /api/payment/webhook
 * @access  Public (but verified with Stripe signature)
 */
export const handleWebhook = async (req: Request, res: Response): Promise<void> => {
  const sig = req.headers['stripe-signature'] as string;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    console.error('⚠️ Webhook secret not configured');
    res.status(400).send('Webhook secret not configured');
    return;
  }

  let event: Stripe.Event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
  } catch (err: any) {
    console.error('⚠️ Webhook signature verification failed:', err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  // Handle the event
  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleSuccessfulCheckout(session);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdated(subscription);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        await handleRecurringPaymentSucceeded(invoice);
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(invoice);
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        await handleChargeRefunded(charge);
        break;
      }

      case 'charge.dispute.created': {
        const dispute = event.data.object as Stripe.Dispute;
        await handleDisputeCreated(dispute);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.json({ received: true });
  } catch (error: any) {
    console.error('Error handling webhook:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
};

/**
 * Helper function to process successful checkout
 */
async function handleSuccessfulCheckout(session: Stripe.Checkout.Session) {
  const userId = session.metadata?.userId;
  const planName = session.metadata?.planName;
  const planInterval = session.metadata?.planInterval;
  const productId = session.metadata?.productId;

  if (!userId) {
    console.error('No userId in session metadata');
    return;
  }

  console.log(`✅ Processing successful payment for user ${userId}`);

  try {
    // Find or create product
    let product = await Product.findOne({ productId });

    if (!product) {
      // Create a default product
      product = await Product.create({
        productId: productId || 'default',
        name: planName || 'Subscription',
        description: `${planName} subscription`,
        price: (session.amount_total || 0) / 100, // Convert from cents
        currency: (session.currency || 'eur').toUpperCase(),
        billingPeriod: planInterval === 'year' ? 'yearly' : 'monthly',
        isActive: true,
      });
    }

    // Process the subscription payment and get the result
    const result = await processSubscriptionPayment({
      userId,
      productId: productId || 'default',
      store: 'stripe',
      amount: product.price,
      currency: product.currency,
    });

    // Store Stripe subscription ID if this is a subscription (not one-time payment)
    if (session.subscription && result.subscription) {
      const subscription = await Subscription.findById(result.subscription._id);
      if (subscription) {
        subscription.stripeSubscriptionId = session.subscription as string;
        await subscription.save();
      }
    }

    console.log(`✅ Subscription activated for user ${userId}`);
  } catch (error) {
    console.error('Error processing successful checkout:', error);
    throw error;
  }
}

/**
 * Handle subscription updated event from Stripe
 */
async function handleSubscriptionUpdated(stripeSubscription: Stripe.Subscription) {
  try {
    const userId = stripeSubscription.metadata?.userId;
    if (!userId) {
      console.error('No userId in subscription metadata');
      return;
    }

    console.log(`📝 Updating subscription for user ${userId}`);

    const user = await User.findById(userId);
    if (!user || !user.activeSubscriptionId) {
      console.error(`User or subscription not found for user ${userId}`);
      return;
    }

    // Update subscription expiration date if changed
    const subscription = await Subscription.findById(user.activeSubscriptionId);
    if (subscription && (stripeSubscription as any).current_period_end) {
      const newExpirationDate = new Date((stripeSubscription as any).current_period_end * 1000);
      subscription.expirationDate = newExpirationDate;
      subscription.renewalDate = newExpirationDate;
      subscription.status = stripeSubscription.status === 'active' ? 'active' : 'canceled';
      subscription.autoRenewing = !(stripeSubscription as any).cancel_at_period_end;
      await subscription.save();

      // Update user
      user.subscriptionExpiresAt = newExpirationDate;
      user.subscriptionStatus = stripeSubscription.status === 'active' ? 'active' : 'canceled';
      await user.save();

      console.log(`✅ Subscription updated for user ${userId}`);
    }
  } catch (error) {
    console.error('Error handling subscription update:', error);
  }
}

/**
 * Handle subscription deleted event from Stripe
 */
async function handleSubscriptionDeleted(stripeSubscription: Stripe.Subscription) {
  try {
    const userId = stripeSubscription.metadata?.userId;
    if (!userId) {
      console.error('No userId in subscription metadata');
      return;
    }

    console.log(`🗑️ Canceling subscription for user ${userId}`);

    const user = await User.findById(userId);
    if (!user) {
      console.error(`User not found: ${userId}`);
      return;
    }

    // Mark subscription as canceled
    if (user.activeSubscriptionId) {
      const subscription = await Subscription.findById(user.activeSubscriptionId);
      if (subscription) {
        subscription.status = 'canceled';
        subscription.autoRenewing = false;
        subscription.canceledAt = new Date();
        await subscription.save();
      }
    }

    // Update user
    user.subscriptionStatus = 'canceled';
    user.isSubscribed = false;
    await user.save();

    console.log(`✅ Subscription canceled for user ${userId}`);
  } catch (error) {
    console.error('Error handling subscription deletion:', error);
  }
}

/**
 * Handle recurring payment succeeded (monthly/yearly renewals)
 */
async function handleRecurringPaymentSucceeded(invoice: Stripe.Invoice) {
  try {
    const subscription = (invoice as any).subscription;
    if (!subscription || typeof subscription !== 'string') {
      console.log('No subscription ID in invoice');
      return;
    }

    // Get the full subscription object
    const stripeSubscription = await stripe.subscriptions.retrieve(subscription);
    const userId = stripeSubscription.metadata?.userId;
    const productId = stripeSubscription.metadata?.productId;

    if (!userId || !productId) {
      console.error('Missing userId or productId in subscription metadata');
      return;
    }

    console.log(`💰 Processing recurring payment for user ${userId}`);

    // Find product
    const product = await Product.findOne({ productId });
    if (!product) {
      console.error(`Product not found: ${productId}`);
      return;
    }

    // Process the renewal payment
    const result = await processSubscriptionPayment({
      userId,
      productId,
      store: 'stripe',
      amount: (invoice.amount_paid || 0) / 100, // Convert from cents
      currency: (invoice.currency || 'eur').toUpperCase(),
    });

    // If auto-renewal was disabled by admin, log it but don't fail
    if (result.skipped) {
      console.log(`⚠️ Auto-renewal skipped for user ${userId} - subscription renewal is disabled (${result.message})`);
      console.log(`📝 Payment recorded under ID: ${result.paymentId}`);
      return;
    }

    console.log(`✅ Recurring payment processed for user ${userId}`);
  } catch (error) {
    console.error('Error handling recurring payment:', error);
  }
}

/**
 * Handle payment failed event
 */
async function handlePaymentFailed(invoice: Stripe.Invoice) {
  try {
    const subscription = (invoice as any).subscription;
    if (!subscription || typeof subscription !== 'string') {
      return;
    }

    const stripeSubscription = await stripe.subscriptions.retrieve(subscription);
    const userId = stripeSubscription.metadata?.userId;

    if (!userId) {
      console.error('No userId in subscription metadata');
      return;
    }

    console.log(`❌ Payment failed for user ${userId}`);

    const user = await User.findById(userId);
    if (!user) {
      return;
    }

    // Update user subscription status to grace period
    user.subscriptionStatus = 'grace';
    await user.save();

    // Update subscription to grace status
    if (user.activeSubscriptionId) {
      const subscription = await Subscription.findById(user.activeSubscriptionId);
      if (subscription) {
        subscription.status = 'grace';
        // Set grace period for 7 days
        const graceEnd = new Date();
        graceEnd.setDate(graceEnd.getDate() + 7);
        subscription.graceExpirationDate = graceEnd;
        await subscription.save();
      }
    }

    console.log(`✅ User ${userId} moved to grace period`);
  } catch (error) {
    console.error('Error handling payment failure:', error);
  }
}

/**
 * Handle refund from Stripe charge.refunded webhook
 */
async function handleChargeRefunded(charge: Stripe.Charge) {
  try {
    console.log(`💰 Processing refund for charge: ${charge.id}`);

    // Get refund details
    const refundAmount = charge.amount_refunded / 100; // Convert from cents
    const currency = charge.currency.toUpperCase();
    const isFullRefund = charge.refunded;

    // Try to find the payment record by transaction ID
    const paymentRecord = await PaymentRecord.findOne({
      storeTransactionId: charge.payment_intent || charge.id,
      store: 'stripe',
    });

    if (!paymentRecord) {
      console.warn(`⚠️ Payment record not found for charge: ${charge.id}`);
      return;
    }

    // Update payment record with refund info
    paymentRecord.status = isFullRefund ? 'refunded' : 'partially_refunded';
    paymentRecord.refundAmount = refundAmount;
    paymentRecord.refundDate = new Date();
    paymentRecord.refundReason = 'customer_request';
    await paymentRecord.save();

    // Find user
    const user = await User.findById(paymentRecord.userId);
    if (!user) {
      console.error(`User not found for refund: ${paymentRecord.userId}`);
      return;
    }

    // If full refund, cancel the subscription
    if (isFullRefund && paymentRecord.subscriptionId) {
      const subscription = await Subscription.findById(paymentRecord.subscriptionId);
      if (subscription) {
        subscription.status = 'refunded';
        subscription.canceledAt = new Date();
        subscription.refundedAt = new Date();
        await subscription.save();

        // Update user - use 'canceled' since 'refunded' is not a valid user status
        user.isSubscribed = false;
        user.subscriptionStatus = 'canceled';
        await user.save();

        // Create subscription event
        await SubscriptionEvent.create({
          subscriptionId: subscription._id,
          userId: user._id,
          eventType: 'subscription_refunded',
          store: 'stripe',
          hasFinancialImpact: true,
          amount: refundAmount,
          currency,
        });
      }
    }

    // Send refund notification email
    await emailService.sendRefundNotification(user.email, user.name || 'Customer', {
      amount: refundAmount,
      currency: currency === 'EUR' ? '€' : currency,
      transactionId: charge.id,
    });

    // Refund processed successfully
  } catch (error) {
    console.error('❌ Error handling refund:', error);
  }
}

/**
 * Handle dispute/chargeback from Stripe
 */
async function handleDisputeCreated(dispute: Stripe.Dispute) {
  try {
    console.log(`⚠️ Dispute/chargeback created: ${dispute.id}`);

    const chargeId = typeof dispute.charge === 'string' ? dispute.charge : dispute.charge?.id;
    if (!chargeId) {
      console.error('No charge ID in dispute');
      return;
    }

    // Find the payment record
    const paymentRecord = await PaymentRecord.findOne({
      storeTransactionId: chargeId,
      store: 'stripe',
    });

    if (!paymentRecord) {
      console.warn(`⚠️ Payment record not found for dispute: ${chargeId}`);
      return;
    }

    // Update payment record
    paymentRecord.status = 'disputed';
    await paymentRecord.save();

    // Find user
    const user = await User.findById(paymentRecord.userId);
    if (!user) {
      return;
    }

    // Dispute logged

    // Create subscription event for tracking
    if (paymentRecord.subscriptionId) {
      await SubscriptionEvent.create({
        subscriptionId: paymentRecord.subscriptionId,
        userId: user._id,
        eventType: 'chargeback_initiated',
        store: 'stripe',
        hasFinancialImpact: true,
        amount: dispute.amount / 100,
        currency: dispute.currency.toUpperCase(),
        metadata: {
          disputeId: dispute.id,
          reason: dispute.reason,
        },
      });
    }
  } catch (error) {
    console.error('❌ Error handling dispute:', error);
  }
}
