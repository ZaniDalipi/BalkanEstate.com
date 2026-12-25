import { signInAs } from '../../../__tests__/security/helpers';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import { agencyYearFor } from '../application/agencyYear';

const DAY = 86_400_000;

describe('the free first year of an agency', () => {
  it('starts once per account, also when the agency is made again', async () => {
    const { id } = await signInAs({ role: 'agent' });
    const first = await agencyYearFor(id);
    expect(first.source).toBe('free');
    expect(Math.round((+first.expiresAt - Date.now()) / DAY)).toBe(365);
    const later = new Date(Date.now() + 200 * DAY);
    expect((await agencyYearFor(id, later)).expiresAt).toEqual(first.expiresAt);
  });

  it('ends without a charge: then a plan is needed', async () => {
    const { id } = await signInAs({ role: 'agent' });
    await User.updateOne({ _id: id }, { agencyYearStartedAt: new Date(Date.now() - 366 * DAY) });
    await expect(agencyYearFor(id)).rejects.toMatchObject({ statusCode: 402, code: 'AGENCY_PLAN_REQUIRED' });
  });

  it('gives way to a paid agency plan', async () => {
    const { id } = await signInAs({ role: 'agent' });
    await User.updateOne({ _id: id }, { agencyYearStartedAt: new Date(Date.now() - 366 * DAY) });
    const until = new Date(Date.now() + 100 * DAY);
    await Subscription.create({
      userId: id, productId: 'seller_enterprise_yearly', store: 'web', status: 'active', startDate: new Date(), renewalDate: until, expirationDate: until, price: 1000, currency: 'EUR',
    });
    expect(await agencyYearFor(id)).toEqual({ expiresAt: until, source: 'paid' });
  });
});
