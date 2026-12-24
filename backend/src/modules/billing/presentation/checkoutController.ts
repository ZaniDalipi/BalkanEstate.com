import { Request, Response } from 'express';
import { User } from '../../users/models';
import Product from '../infrastructure/models/Product';
import DiscountCode from '../infrastructure/models/DiscountCode';
import { paymentProviderFactory } from '../infrastructure/paymentProviderFactory';
import { paymentLogger } from '../../../infrastructure/logging/logger';
import { stripe } from '../infrastructure/stripeClient';

/**
 * @desc    Create a Stripe Checkout Session for external payment
 * @route   POST /api/payment/create-checkout-session
 * @access  Private
 */
export const createCheckoutSession = async (req: Request, res: Response): Promise<void> => {
  try {
    const { planName, planInterval, amount, productId } = req.body;
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Validate amount
    if (!amount || amount <= 0) {
      res.status(400).json({ message: 'Invalid amount' });
      return;
    }

    // SECURITY: Validate amount against product price to prevent client-side manipulation
    if (productId) {
      const product = await Product.findOne({ productId });
      if (product && Math.abs(amount - product.price) > 0.50) {
        paymentLogger.warn(`Price mismatch: client sent ${amount}, product price is ${product.price} (user ${userId})`);
        res.status(400).json({ message: 'Amount does not match product price' });
        return;
      }
    }

    // Get the base URL from environment or request
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'eur',
            product_data: {
              name: planName,
              description: `${planName} - ${planInterval} subscription`,
            },
            unit_amount: Math.round(amount * 100), // Convert to cents
            recurring: planInterval === 'month' || planInterval === 'year'
              ? { interval: planInterval === 'year' ? 'year' : 'month' }
              : undefined,
          },
          quantity: 1,
        },
      ],
      mode: planInterval === 'month' || planInterval === 'year' ? 'subscription' : 'payment',
      success_url: `${baseUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/payment/cancel`,
      client_reference_id: userId.toString(),
      metadata: {
        userId: userId.toString(),
        planName,
        planInterval,
        productId: productId || 'default',
        userEmail: user.email,
      },
    });

    // Session created successfully

    res.status(200).json({
      success: true,
      sessionId: session.id,
      url: session.url, // This is the Stripe-hosted payment page URL
    });
  } catch (error: any) {
    paymentLogger.error('Error creating checkout session:', error);
    res.status(500).json({ message: 'Error creating checkout session' });
  }
};

/**
 * @desc    Create a unified payment session (routes to appropriate provider based on country)
 * @route   POST /api/payments/create-payment
 * @access  Private
 *
 * This is the recommended endpoint for creating payments. It automatically
 * selects the best payment provider based on the user's country:
 * - Stripe for EU countries (Greece, Croatia, Bulgaria, Romania, Slovenia)
 * - PaySera for non-EU Balkans (Serbia, Albania, Bosnia, N. Macedonia, Montenegro, Kosovo)
 */
export const createUnifiedPayment = async (req: Request, res: Response): Promise<void> => {
  try {
    const { planName, planInterval, amount, productId, countryCode, language, discountCode } = req.body;
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Validate required fields
    if (!amount || amount <= 0) {
      res.status(400).json({ message: 'Invalid amount' });
      return;
    }

    if (!planName) {
      res.status(400).json({ message: 'Plan name is required' });
      return;
    }

    // SECURITY: Validate amount against product price (minus a valid discount code)
    // to prevent client-side manipulation
    let appliedDiscountCode: string | undefined;
    if (productId) {
      const product = await Product.findOne({ productId });
      let expectedAmount = product?.price;

      if (product && discountCode) {
        const code = await DiscountCode.findOne({ code: String(discountCode).trim().toUpperCase() });
        const validation = code
          ? code.isValid(String(userId), productId, product.price)
          : { valid: false, reason: 'Invalid discount code' };
        if (!code || !validation.valid) {
          res.status(400).json({ message: validation.reason || 'Invalid discount code' });
          return;
        }
        expectedAmount = product.price - code.calculateDiscount(product.price);
        appliedDiscountCode = code.code;
      }

      if (product && expectedAmount !== undefined && Math.abs(amount - expectedAmount) > 0.50) {
        paymentLogger.warn(`Price mismatch: client sent ${amount}, expected ${expectedAmount} (product price ${product.price}, user ${userId})`);
        res.status(400).json({ message: 'Amount does not match product price' });
        return;
      }
    }

    // Use provided country code or try to detect from user profile
    const userCountry = countryCode?.toUpperCase() || user.country?.toUpperCase() || 'GR';

    // Check if country is supported
    if (!paymentProviderFactory.isCountrySupported(userCountry)) {
      console.warn(`⚠️ Country ${userCountry} not in our primary list, defaulting to Stripe`);
    }

    // Create payment using the factory
    const result = await paymentProviderFactory.createPayment({
      userId: userId.toString(),
      userEmail: user.email,
      countryCode: userCountry,
      amount,
      productId: productId || 'default',
      planName,
      planInterval: planInterval || 'month',
      language: language || 'en',
      firstName: user.name?.split(' ')[0],
      lastName: user.name?.split(' ').slice(1).join(' '),
      discountCode: appliedDiscountCode,
    });

    if (!result.success) {
      res.status(500).json({
        success: false,
        message: 'Failed to create payment session',
        error: result.error,
      });
      return;
    }

    // Payment session created successfully

    res.status(200).json({
      success: true,
      provider: result.provider,
      paymentUrl: result.paymentUrl,
      sessionId: result.sessionId,
      orderId: result.orderId,
      countryCode: userCountry,
      providerInfo: paymentProviderFactory.getProviderInfo(result.provider),
    });
  } catch (error: any) {
    paymentLogger.error('Error creating unified payment:', error);
    res.status(500).json({ message: 'Error creating payment' });
  }
};

/**
 * @desc    Verify payment session and return status
 * @route   GET /api/payment/verify-session/:sessionId
 * @access  Private
 */
export const verifySession = async (req: Request, res: Response): Promise<void> => {
  try {
    const sessionId = req.params.sessionId as string;
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    // Retrieve the session from Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    // Verify this session belongs to the current user
    if (session.client_reference_id !== userId.toString()) {
      res.status(403).json({ message: 'Session does not belong to current user' });
      return;
    }

    res.status(200).json({
      success: true,
      paymentStatus: session.payment_status,
      customerEmail: session.customer_email,
      amountTotal: session.amount_total ? session.amount_total / 100 : 0,
    });
  } catch (error: any) {
    console.error('Error verifying session:', error);
    res.status(500).json({ message: 'Error verifying session' });
  }
};

/**
 * @desc    Get customer portal URL for managing subscription
 * @route   GET /api/payments/customer-portal
 * @access  Private
 */
export const getCustomerPortal = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?._id;
    if (!userId) {
      res.status(401).json({ message: 'User not authenticated' });
      return;
    }

    const user = await User.findById(userId).lean();
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    res.status(404).json({ message: 'Customer portal not available' });
  } catch (error: any) {
    console.error('Error getting customer portal:', error);
    res.status(500).json({ message: 'Error getting customer portal' });
  }
};
