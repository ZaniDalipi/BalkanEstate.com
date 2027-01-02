/** The scheduled work for featured agencies: ending placements, and the reminder with a renewal coupon. (Moved from billing's job tests.) */
import { Agency } from '../../agencies/models';
import { User } from '../../users/models';
import { emailService } from '../../notifications';
import { AgencyFeaturedSubscription, PromotionCoupon } from '../../billing/models';
import { expireFeaturedSubscriptions, remindExpiringFeaturedSubscriptions } from '../application/featuredSubscriptionExpiry';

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

