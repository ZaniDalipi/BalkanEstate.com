import Stripe from 'stripe';

// Stripe is not used - Paddle and PaySera are the active payment providers
// Keeping Stripe initialization for legacy webhook handling only
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;

export const stripe = new Stripe(STRIPE_SECRET_KEY || 'sk_not_configured', {
  apiVersion: '2026-02-25.clover',
});
