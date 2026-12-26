/** Emails sent for a saved search open that search on the site, by the id the site knows it by. */
import mongoose from 'mongoose';
import EmailConfig from '../models/EmailConfig';
import { defaultEmailConfigs, pointDigestAtSavedSearch } from '../seeds/emailConfigSeed';
import emailService from '../services/emailService';
import { encodeId } from '../utils/idObfuscation';

const searchId = String(new mongoose.Types.ObjectId());
const LINK = `/saved-searches/${encodeId(searchId)}"`;
const to = { recipientEmail: 'buyer@test.local', recipientName: 'Buyer', searchName: 'Coast' };
const home = { id: 'p1', title: 'Flat', address: '1 Test St', city: 'Vlore', beds: 1, baths: 1, sqft: 60 };

let sendEmail: jest.SpyInstance;
const html = (): string => sendEmail.mock.calls[0][0].html;
const useTemplate = (key: string, over: Record<string, unknown> = {}) =>
  EmailConfig.create({ ...defaultEmailConfigs.find((config) => config.key === key), ...over });

beforeEach(() => { sendEmail = jest.spyOn(emailService, 'sendEmail').mockResolvedValue(undefined); });
afterEach(() => sendEmail.mockRestore());

describe.each([['the admin template', true], ['the built-in one', false]])('with %s', (_name, hasTemplate) => {
  it('a new match links to its saved search', async () => {
    if (hasTemplate) await useTemplate('property-alert');
    await emailService.sendPropertyAlert({ ...to, searchId, property: { ...home, price: 1000 } });
    expect(html()).toContain(LINK);
    expect(html()).not.toMatch(/href="[^"]*\/search"/);
  });

  it('a digest links to its saved search', async () => {
    if (hasTemplate) await useTemplate('new-listings-digest');
    await emailService.sendNewListingsDigest({ ...to, searchId, frequency: 'daily', properties: [{ ...home, price: 1000 }] });
    expect(html()).toContain(LINK);
    expect(html()).not.toMatch(/href="[^"]*\/search"/);
  });
});

it('a suggestion from no single search links to the list', async () => {
  await useTemplate('property-alert');
  await emailService.sendPropertyAlert({ ...to, property: { ...home, price: 1000 } });
  expect(html()).toContain('/saved-searches"');
});

describe('a digest template already in the database', () => {
  const ctaUrl = async () => (await EmailConfig.findOne({ key: 'new-listings-digest' }).lean())?.ctaUrl;

  it('is pointed at the saved search', async () => {
    await useTemplate('new-listings-digest', { ctaUrl: '{{frontendUrl}}/search' });
    await pointDigestAtSavedSearch();
    expect(await ctaUrl()).toBe('{{searchUrl}}');
  });

  it('is left alone when an admin chose another page', async () => {
    await useTemplate('new-listings-digest', { ctaUrl: '{{frontendUrl}}/villas' });
    await pointDigestAtSavedSearch();
    expect(await ctaUrl()).toBe('{{frontendUrl}}/villas');
  });
});
