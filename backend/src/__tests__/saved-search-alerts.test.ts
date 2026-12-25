/** A saved search emails its owner about a new listing that matches, and only then. */
import mongoose from 'mongoose';

jest.mock('../services/emailService');
jest.mock('../services/pushNotificationService', () => ({ sendPushToUser: jest.fn().mockResolvedValue(undefined) }));

import Property from '../models/Property';
import SavedSearch from '../models/SavedSearch';
import User from '../models/User';
import { sendPropertyAlert } from '../services/emailService';
import { processNewListingAlerts } from '../jobs/propertyAlertsJob';

const sent = sendPropertyAlert as jest.Mock;

const addListing = (over: Record<string, unknown> = {}) =>
  Property.create({
    sellerId: new mongoose.Types.ObjectId(), createdByName: 'Seller', createdByEmail: 'seller@test.local',
    createdAsRole: 'private_seller', listingType: 'sale', title: 'Flat', status: 'active', price: 150000,
    address: '1 Test St', city: 'Sarajevo', country: 'Bosnia and Herzegovina', beds: 3, baths: 1, livingRooms: 1,
    sqft: 80, yearBuilt: 2020, description: 'Test listing', imageUrl: 'https://placeholder.test/a.jpg',
    images: [], specialFeatures: [], materials: [], lat: 43.85, lng: 18.41, propertyType: 'apartment', ...over,
  });

const saveSearch = async (filters: Record<string, unknown>) => {
  const user = await User.create({ name: 'Buyer', email: 'buyer@test.local', password: 'Passw0rd!test', phone: '+38344111222' });
  // The values the search page saves for filters left alone.
  await SavedSearch.create({
    userId: user._id, name: 'My search',
    filters: { query: '', country: 'any', listingType: 'sale', sellerType: 'any', propertyType: 'any', has360Tour: null, ...filters },
  });
};

beforeEach(() => sent.mockReset());

describe('saved-search alerts', () => {
  it.each([
    ['no country chosen', { country: 'any' }],
    ['a country picked from the menu', { country: 'bosnia-herzegovina' }],
    ['a private seller', { sellerType: 'private' }],
  ])('are sent for %s', async (_name, filters) => {
    await saveSearch(filters);
    await addListing();
    await processNewListingAlerts('instant');
    expect(sent).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['another country', { country: 'albania' }],
    ['agents only', { sellerType: 'agent' }],
    ['360° tours only', { has360Tour: true }],
    ['homes facing south', { orientation: 'south' }],
  ])('are not sent when the search asks for %s', async (_name, filters) => {
    await saveSearch(filters);
    await addListing();
    await processNewListingAlerts('instant');
    expect(sent).not.toHaveBeenCalled();
  });

  it('name the search they came from, for the link', async () => {
    await saveSearch({});
    await addListing();
    await processNewListingAlerts('instant');
    expect(sent.mock.calls[0][0].searchId).toBe(String((await SavedSearch.findOne().lean())?._id));
  });

  it('are sent once per listing, not on every run', async () => {
    await saveSearch({});
    await addListing();
    await processNewListingAlerts('instant');
    await processNewListingAlerts('instant');
    expect(sent).toHaveBeenCalledTimes(1);
  });
});
