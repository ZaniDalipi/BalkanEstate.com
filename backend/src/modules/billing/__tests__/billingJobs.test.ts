/** The scheduled billing work: what ends, who is told, and that nobody is told twice. */
import mongoose from 'mongoose';
import { Agency } from '../../agencies/models';
import { User } from '../../users/models';
import { emailService } from '../../notifications';
import { expireAgencySubscriptions } from '../application/agencySubscriptionExpiry';
import { expireFeaturedSubscriptions, remindExpiringFeaturedSubscriptions } from '../application/featuredSubscriptionExpiry';
import { sendSubscriptionReminders } from '../application/subscriptionReminders';
import { AgencyFeaturedSubscription, PromotionCoupon, Subscription, SubscriptionEvent } from '../models';

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number) => new Date(Date.now() + days * DAY);
let n = 0;

const makeOwner = () =>
  User.create({ email: `owner${++n}@example.com`, password: 'Str0ng!Passw0rd', name: 'Owner', phone: `+38344100${100 + n}`, role: 'agent', isSubscribed: true, subscriptionStatus: 'active' });

const makeAgency = async (over: Record<string, unknown> = {}) => {
  const owner = await makeOwner();
  const agency = await Agency.create({
    name: `Agency ${n}`, slug: `agency-${n}`, ownerId: owner._id, email: `agency${n}@example.com`,
    phone: '+38344123456', invitationCode: `CODE-${n}`, ...over,
  });
  return { owner, agency };
};

const featured = (agencyId: unknown, userId: unknown, end: Date) =>
  AgencyFeaturedSubscription.create({
    agencyId, userId, status: 'active', interval: 'weekly', price: 10, currency: 'EUR',
    startDate: inDays(-7), currentPeriodStart: inDays(-7), currentPeriodEnd: end,
  });

const subscription = (userId: unknown, autoRenewing: boolean, expirationDate: Date) =>
  Subscription.create({
    userId, store: 'web', productId: 'pro_monthly', purchaseToken: `token-${++n}`, status: 'active',
    startDate: inDays(-20), renewalDate: expirationDate, expirationDate, autoRenewing, price: 10, currency: 'EUR',
  });

afterEach(() => jest.restoreAllMocks());

describe('featured placements', () => {
  it('ends the ones past their period and unfeatures the agency; leaves running ones', async () => {
    const past = await makeAgency({ isFeatured: true });
    const running = await makeAgency({ isFeatured: true });
    const ended = await featured(past.agency._id, past.owner._id, inDays(-1));
    const kept = await featured(running.agency._id, running.owner._id, inDays(5));

    await expireFeaturedSubscriptions();

    expect((await AgencyFeaturedSubscription.findById(ended._id))?.status).toBe('expired');
    expect((await Agency.findById(past.agency._id))?.isFeatured).toBe(false);
    expect((await AgencyFeaturedSubscription.findById(kept._id))?.status).toBe('active');
    expect((await Agency.findById(running.agency._id))?.isFeatured).toBe(true);
  });

  it('sends a one-use 20% coupon to those ending within a day', async () => {
    const send = jest.spyOn(emailService, 'sendExpiryReminder').mockResolvedValue(undefined);
    const soon = await makeAgency();
    const later = await makeAgency();
    await featured(soon.agency._id, soon.owner._id, new Date(Date.now() + 60_000));
    await featured(later.agency._id, later.owner._id, inDays(5));

    await remindExpiringFeaturedSubscriptions();

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0]).toBe(soon.owner.email);
    const coupons = await PromotionCoupon.find({});
    expect(coupons).toHaveLength(1);
    expect(coupons[0]).toMatchObject({ discountType: 'percentage', discountValue: 20, maxTotalUses: 1, isPublic: false });
  });
});

describe('agency plans', () => {
  it('expire on the agency and its owner, with an audit record; running plans stay', async () => {
    const plan = (expiresAt: Date) => ({ subscription: { plan: 'enterprise', status: 'active', startDate: inDays(-30), expiresAt } });
    const past = await makeAgency(plan(inDays(-1)));
    const running = await makeAgency(plan(inDays(10)));

    await expireAgencySubscriptions();

    expect((await Agency.findById(past.agency._id))?.subscription.status).toBe('expired');
    expect(await User.findById(past.owner._id)).toMatchObject({ isSubscribed: false, subscriptionStatus: 'expired' });
    expect(await SubscriptionEvent.countDocuments({ subscriptionId: past.agency._id, eventType: 'subscription_expired' })).toBe(1);
    expect((await Agency.findById(running.agency._id))?.subscription.status).toBe('active');
    expect(await User.findById(running.owner._id)).toMatchObject({ isSubscribed: true });
  });
});

describe('subscription reminders', () => {
  it('go out 7 days before a renewal and within 3 days of an end, once', async () => {
    const renewal = jest.spyOn(emailService, 'sendAutoRenewalReminder').mockResolvedValue(undefined);
    const ending = jest.spyOn(emailService, 'sendSubscriptionRenewalReminder').mockResolvedValue(undefined);
    const [renews, ends, far] = [await makeOwner(), await makeOwner(), await makeOwner()];
    await subscription(renews._id, true, inDays(7));
    await subscription(ends._id, false, inDays(2));
    await subscription(far._id, false, inDays(20));

    await sendSubscriptionReminders();
    await sendSubscriptionReminders();

    expect(renewal.mock.calls.map(([to]) => to)).toEqual([renews.email]);
    expect(ending.mock.calls.map(([to]) => to)).toEqual([ends.email]);
  });
});

it('uses the in-memory test database', () => {
  expect(mongoose.connection.host).toBe('127.0.0.1');
});
