import EmailConfig from '../models/EmailConfig';
import { defaultEmailConfigs } from '../seeds/emailConfigSeed';
import emailService from '../services/emailService';

const template = defaultEmailConfigs.find((one) => one.key === 'monthly-coupon') as unknown as { bodyTemplate: string };

const sentHtml = async (bodyTemplate: string): Promise<string> => {
  await EmailConfig.collection.insertOne({ ...template, bodyTemplate } as never);
  const send = jest.spyOn(emailService, 'sendEmail').mockResolvedValue(undefined);
  await emailService.sendMonthlyCouponEmail({
    email: 'ana@example.test', userName: 'Ana', planName: 'Pro', totalCoupons: 1,
    couponBreakdown: { highlighted: 0, premium: 1, featured: 0 }, isAgencyMember: false,
    couponCodes: [{ tier: 'premium', code: 'CODE-ONE-1' }],
  } as unknown as Parameters<typeof emailService.sendMonthlyCouponEmail>[0]);
  return send.mock.calls[0][0].html;
};

describe('Monthly coupon email', () => {
  afterEach(() => jest.restoreAllMocks());

  it('lists the codes once', async () => {
    expect((await sentHtml(template.bodyTemplate)).split('CODE-ONE-1')).toHaveLength(2);
  });

  it('adds the codes when an edited template has no place for them', async () => {
    expect((await sentHtml('<p>Hi</p>')).split('CODE-ONE-1')).toHaveLength(2);
  });
});
