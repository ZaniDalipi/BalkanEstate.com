/** Unit tests for the account feature's pure rules. */
import { describe, expect, it } from 'vitest';
import { hasSellerTabs, redirectsToProfile, slugOfTab, tabFromSlug } from '../domain/accountTabs';
import { asksPhoneOnly, blockedByAgency, canPickRole, hasProSubscription, picksRole, roleSwitchNeeds } from '../domain/roles';
import { newPasswordProblem, passwordProblem } from '../domain/passwordRules';
import { browserOf } from '../domain/loginHistory';
import {
  addServiceArea, agentFormFromUser, agentFormWithRecord, agentProfilePayload, basicProfilePayload, hasOfficePin,
  parseSpecializations, removeServiceArea, toggleLanguage, userWithAgentReply,
} from '../domain/agentProfileForm';
import { adaptAvatarToGender, randomAvatarOptions } from '../domain/avatarChoices';
import { avatarForNewGender, getDefaultAvatarOptions, parseAvatarOptions } from '../domain/avatarOptions';
import {
  canDownloadSales, filterSales, formatCountShort, formatEuroShort, salesCsvName, statsFromUser, summarizeSales,
  withListingFallback, type SaleRecord,
} from '../domain/profileStats';
import type { AccountUser } from '../domain/accountUser';

const USER: AccountUser = { id: 'u1', name: 'Ana', email: 'ana@example.test', role: 'agent' };

describe('tabs', () => {
  it('reads slugs and aliases, falling back to the listings', () => {
    expect(tabFromSlug('stats')).toBe('performance');
    expect(tabFromSlug('import-review')).toBe('importReview');
    expect(tabFromSlug('nonsense')).toBe('listings');
    expect(tabFromSlug(undefined)).toBe('listings');
    expect(slugOfTab('importReview')).toBe('import-review');
  });

  it('gives sellers, and buyers whose plan lists, the seller tabs', () => {
    expect(hasSellerTabs({ role: 'private_seller' })).toBe(true);
    expect(hasSellerTabs({ role: 'buyer' })).toBe(false);
    expect(hasSellerTabs({ role: 'buyer', subscription: { listingsLimit: 3 } })).toBe(true);
    expect(redirectsToProfile('performance', false)).toBe(true);
    expect(redirectsToProfile('security', false)).toBe(false);
    expect(redirectsToProfile('performance', true)).toBe(false);
  });
});

describe('roles', () => {
  it('keeps admins out of the picker and agents from becoming buyers', () => {
    expect(picksRole('admin')).toBe(false);
    expect(picksRole('buyer')).toBe(true);
    expect(canPickRole('agent', 'buyer')).toBe(false);
    expect(canPickRole('buyer', 'agent')).toBe(true);
    expect(blockedByAgency('private_seller', 'ag1')).toBe(true);
    expect(blockedByAgency('private_seller', undefined)).toBe(false);
  });

  it('says what a switch still needs', () => {
    expect(roleSwitchNeeds({}, 'agent')).toBe('license');
    expect(roleSwitchNeeds({ licenseNumber: 'L' }, 'agent')).toBe('phone');
    expect(roleSwitchNeeds({ phone: '+1' }, 'private_seller')).toBeNull();
    expect(roleSwitchNeeds({}, 'buyer')).toBeNull();
    expect(asksPhoneOnly('private_seller', {})).toBe(true);
    expect(asksPhoneOnly('agent', {})).toBe(false);
  });

  it('knows an active pro plan', () => {
    expect(hasProSubscription({ tier: 'pro', plan: 'pro_yearly', status: 'trial' })).toBe(true);
    expect(hasProSubscription({ tier: 'pro', plan: 'pro_yearly', status: 'cancelled' })).toBe(false);
    expect(hasProSubscription(undefined)).toBe(false);
  });
});

describe('password rules', () => {
  it.each([
    ['Ab1!', 'security.passwordMinLength'],
    ['abcdefg1!', 'security.passwordNeedsUppercase'],
    ['ABCDEFG1!', 'security.passwordNeedsLowercase'],
    ['Abcdefgh!', 'security.passwordNeedsNumber'],
    ['Abcdefg12', 'security.passwordNeedsSpecial'],
  ])('flags %s', (pw, key) => expect(passwordProblem(pw)?.key).toBe(key));

  it('then checks the repeat', () => {
    expect(passwordProblem('Abcdefg1!')).toBeNull();
    expect(newPasswordProblem('Abcdefg1!', 'Abcdefg1?')?.key).toBe('security.passwordsDoNotMatch');
    expect(newPasswordProblem('Abcdefg1!', 'Abcdefg1!')).toBeNull();
  });
});

describe('login history', () => {
  it('names the browser (Edge reads as Chrome, an open item)', () => {
    expect(browserOf(undefined)).toBe('unknown');
    expect(browserOf('Mozilla/5.0 Firefox/121.0')).toBe('Firefox');
    expect(browserOf('Mozilla/5.0 Chrome/120.0 Safari/537.36 Edg/120.0')).toBe('Chrome');
    expect(browserOf('curl/8')).toBe('other');
  });
});

describe('agent profile form', () => {
  it('fills from the user, keeping a pin the user lacks', () => {
    const form = agentFormFromUser({ ...USER, specializations: ['Luxury', 'Land'] }, { ...agentFormFromUser(USER), lat: 42, lng: 20 });
    expect(form).toMatchObject({ languages: ['English'], specializations: 'Luxury, Land', yearsOfExperience: 0, lat: 42, lng: 20 });
  });

  it('takes the record over the form, keeping the address', () => {
    const form = { ...agentFormFromUser(USER), streetAddress: 'Rr. 1' };
    expect(agentFormWithRecord(form, { languages: ['Greek'], yearsOfExperience: 4 })).toMatchObject({ languages: ['Greek'], yearsOfExperience: 4, streetAddress: 'Rr. 1' });
  });

  it('builds what each save sends', () => {
    const form = { ...agentFormFromUser(USER), specializations: ' Luxury, ,Land ', yearsOfExperience: '' as const, city: 'Tirana', streetAddress: '' };
    expect(parseSpecializations(form.specializations)).toEqual(['Luxury', 'Land']);
    expect(agentProfilePayload(form, ['Albanian'])).toEqual({ languages: ['Albanian'], specializations: ['Luxury', 'Land'], serviceAreas: [], yearsOfExperience: 0, lat: 0, lng: 0 });
    expect(basicProfilePayload(USER, form, '+355')).toEqual({ name: 'Ana', phone: '+355', city: 'Tirana', country: '', address: '', avatarUrl: undefined, gender: 'male' });
  });

  it('prefers the server\'s answer over what was sent', () => {
    const sent = agentProfilePayload(agentFormFromUser(USER));
    expect(userWithAgentReply(USER, sent, { yearsOfExperience: 7 })).toMatchObject({ yearsOfExperience: 7, languages: ['English'] });
    expect(userWithAgentReply(USER, sent, null)).toMatchObject({ yearsOfExperience: 0, lat: 0 });
  });

  it('edits languages and areas, and knows an unset pin', () => {
    expect(toggleLanguage(['English'], 'Greek')).toEqual(['English', 'Greek']);
    expect(toggleLanguage(['English', 'Greek'], 'English')).toEqual(['Greek']);
    expect(addServiceArea(['Tirana'], 'Tirana')).toEqual(['Tirana']);
    expect(removeServiceArea(['Tirana', 'Durrës'], 'Tirana')).toEqual(['Durrës']);
    expect(hasOfficePin({ lat: 0, lng: 0 })).toBe(false);
    expect(hasOfficePin({ lat: 41.3, lng: 19.8 })).toBe(true);
  });
});

describe('avatar options', () => {
  it('reads saved options, ignoring anything else', () => {
    const saved = getDefaultAvatarOptions('male');
    expect(parseAvatarOptions(JSON.stringify(saved))).toEqual(saved);
    expect(parseAvatarOptions('{"top":"x"}')).toBeNull();
    expect(parseAvatarOptions('not json')).toBeNull();
    expect(parseAvatarOptions(undefined)).toBeNull();
  });

  it('adapts to a gender', () => {
    const bearded = { ...getDefaultAvatarOptions('male'), facialHair: 'beardLight' };
    expect(adaptAvatarToGender(bearded, 'female')).toMatchObject({ top: 'longButNotTooLong', facialHair: '' });
    expect(adaptAvatarToGender({ ...bearded, top: 'straight01' }, 'female').top).toBe('straight01');
    expect(avatarForNewGender({ ...bearded, top: 'straight01' }, 'female').top).toBe('longButNotTooLong');
    expect(avatarForNewGender(bearded, 'male').facialHair).toBe('beardLight');
  });

  it('randomizes from the tables, with no beard for women', () => {
    const always = () => 0.99;
    expect(randomAvatarOptions('female', always).facialHair).toBe('');
    expect(randomAvatarOptions('male', always).facialHair).not.toBe('');
    expect(randomAvatarOptions('male', () => 0)).toMatchObject({ skinColor: 'f8d5c0', accessories: '', facialHair: '' });
  });
});

describe('profile statistics', () => {
  const NOW = new Date(2026, 5, 15);
  const sale = (id: string, price: number, soldAt: Date, type = 'house', days = 10): SaleRecord => ({
    _id: id, propertyAddress: 'a', propertyCity: 'c', propertyCountry: 'Albania', propertyType: type, salePrice: price,
    currency: 'EUR', soldAt: soldAt.toISOString(), totalViews: 0, totalSaves: 0, daysOnMarket: days,
  });
  const SALES = [sale('1', 90_000, new Date(2026, 5, 2), 'Apartment', 10), sale('2', 600_000, new Date(2025, 3, 1), 'house', 30)];

  it('falls back to the user\'s own listing counts', () => {
    expect(statsFromUser({ listingsCount: 2 })).toMatchObject({ activeListings: 2, totalListings: 0, totalViews: 0 });
    expect(withListingFallback({ totalViews: 5 } as never, { listingsCount: 3, totalListingsCreated: 4 })).toMatchObject({ activeListings: 3, totalListings: 4, totalViews: 5 });
  });

  it('filters by type (any case), date and price', () => {
    expect(filterSales(SALES, { type: 'apartment', date: 'all', price: 'all' }, NOW).map(s => s._id)).toEqual(['1']);
    expect(filterSales(SALES, { type: 'all', date: 'thisMonth', price: 'all' }, NOW).map(s => s._id)).toEqual(['1']);
    expect(filterSales(SALES, { type: 'all', date: 'lastYear', price: '500k-1m' }, NOW).map(s => s._id)).toEqual(['2']);
  });

  it('sums the sales shown', () => {
    expect(summarizeSales(SALES)).toEqual({ totalSales: 2, totalRevenue: 690_000, averageSalePrice: 345_000, averageDaysOnMarket: 20 });
    expect(summarizeSales([]).totalSales).toBe(0);
  });

  it('lets paid plans download', () => {
    expect(canDownloadSales({ subscriptionPlan: 'Enterprise' }, null, NOW)).toBe(true);
    expect(canDownloadSales({}, { productId: 'pro', status: 'active', expirationDate: '2027-01-01' }, NOW)).toBe(true);
    expect(canDownloadSales({}, { productId: 'pro', status: 'active', expirationDate: '2026-01-01' }, NOW)).toBe(false);
    expect(canDownloadSales({}, null, NOW)).toBe(false);
  });

  it('formats short numbers and the file name', () => {
    expect(formatEuroShort(2_350_000)).toBe('€2.4M');
    expect(formatEuroShort(783_333)).toBe('€783K');
    expect(formatEuroShort(900)).toBe('€900');
    expect(formatCountShort(15_400)).toBe('15K');
    expect(salesCsvName(new Date('2026-03-10T12:00:00Z'))).toBe('sales_history_2026-03-10.csv');
  });
});
