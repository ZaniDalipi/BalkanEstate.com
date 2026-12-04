/** Unit tests for the agencies feature's pure rules (domain/). */
import { describe, expect, it } from 'vitest';
import { agencyCreatedMessage, agencyForCreate, canSkipAgencyPayment, DEFAULT_CHECKOUT_PLAN, discountedPrice } from '../domain/agencyCheckout';
import { isAgentCouponCode, mergePromotionCoupons, normalizeJoinCode, redeemErrorMessage, userAfterCouponRedeem } from '../domain/agencyCoupons';
import { directoryLeaders, directoryTotals, isDirectorySort, rankBannerCss, rankMedal, sortAgencies } from '../domain/agencyDirectory';
import { editFormFromAgency, emptyEditForm, sanitizeEditForm, validateEditForm } from '../domain/agencyEditForm';
import { firstHitPosition, geocodeQuery } from '../domain/agencyGeocode';
import { DEFAULT_GRADIENT_CSS, GRADIENT_PRESETS, presetGradientCss, resolveGradientCss } from '../domain/agencyGradient';
import {
  AGENT_COUPON_FORMAT, currentAgencyStatus, isAgentUser, isSubscriptionError, managementRedeemError,
  pendingAgentRequests, requestAgencyName, requestSentAt,
} from '../domain/agencyManagement';
import { agencyAfterMemberRemoved, freeAgentCoupon, isMemberAdmin, withAdmin, withoutMember } from '../domain/agencyMembers';
import { getAgencyPermissions, isViewer } from '../domain/agencyPermissions';
import {
  countListingTypes, descriptionParagraphs, filterByListingType, hasMapPosition, rankBadge, rankMembers, salesStats, splitByStatus,
} from '../domain/agencyStats';
import type { AgencyDetail, AgencyMember, AgencyProperty } from '../domain/agencyTypes';
import { DEFAULT_ENTERPRISE_PLAN, enterprisePlanFrom, findEnterpriseProduct } from '../domain/enterprisePlan';

const agency = (over: Partial<AgencyDetail> = {}) => ({ _id: 'ag1', name: 'Alba', ownerId: 'owner1', admins: ['adm1'], ...over }) as AgencyDetail;
const member = (id: string, stats: AgencyMember['stats'] = {}) => ({ id, _id: id, name: id, stats }) as AgencyMember;
const prop = (over: Partial<AgencyProperty>) => over as AgencyProperty;

describe('permissions', () => {
  const perms = (viewer: Parameters<typeof getAgencyPermissions>[2], members: AgencyMember[] = [], auth = true) =>
    getAgencyPermissions(agency(), members, viewer, auth);

  it('the owner (id or _id, populated or not) is owner and admin', () => {
    expect(perms({ _id: 'owner1' })).toMatchObject({ isOwner: true, isAdmin: true, canSeeAdminInfo: true });
    const populated = getAgencyPermissions(agency({ ownerId: { _id: 'owner1' } as AgencyDetail['ownerId'] }), [], { id: 'owner1' }, true);
    expect(populated.isOwner).toBe(true);
  });

  it('a listed admin is admin, not owner', () => {
    expect(perms({ id: 'adm1' })).toMatchObject({ isOwner: false, isAdmin: true, canSeeCoupons: true });
  });

  it('a platform admin sees admin info without being an agency admin', () => {
    expect(perms({ id: 'x', role: 'super_admin' })).toMatchObject({ isAdmin: false, isPlatformAdmin: true, canSeeAdminInfo: true });
  });

  it('only a signed-in agent outside any agency may request to join', () => {
    expect(perms({ id: 'a', role: 'agent' }).canRequestToJoin).toBe(true);
    expect(perms({ id: 'a', role: 'agent', agencyId: 'other' }).canRequestToJoin).toBe(false);
    expect(perms({ id: 'a', role: 'agent' }, [member('a')]).canRequestToJoin).toBe(false);
    expect(perms({ id: 'a', role: 'buyer' }).canRequestToJoin).toBe(false);
    expect(perms({ id: 'a', role: 'agent' }, [], false).canRequestToJoin).toBe(false);
  });

  it('members see the coupons, but load them only when signed in', () => {
    expect(perms({ id: 'm' }, [member('m')])).toMatchObject({ isAlreadyMember: true, canSeeCoupons: true, loadsCoupons: true });
    expect(perms({ id: 'm' }, [member('m')], false).loadsCoupons).toBe(false);
  });

  it('pro needs the pro tier and an active or trial plan', () => {
    expect(perms({ id: 'p', subscription: { tier: 'pro', status: 'trial' } }).hasProSubscription).toBe(true);
    expect(perms({ id: 'p', subscription: { tier: 'pro', status: 'expired' } }).hasProSubscription).toBe(false);
  });

  it('isViewer matches either id', () => {
    expect(isViewer({ _id: 'u' }, 'u')).toBe(true);
    expect(isViewer(null, 'u')).toBe(false);
  });
});

describe('members', () => {
  it('removing a member drops them, frees their code and counts one agent fewer', () => {
    expect(withoutMember([member('a'), member('b')], 'a').map(m => m.id)).toEqual(['b']);
    const coupons = { available: 1, used: 1, coupons: [{ code: 'X', status: 'used' as const, usedBy: { _id: 'a' } }] };
    const freed = freeAgentCoupon(coupons as AgencyDetail['agentCoupons'], 'a');
    expect(freed).toMatchObject({ available: 2, used: 0 });
    expect(freed?.coupons?.[0]).toMatchObject({ status: 'available', usedBy: null });
    expect(agencyAfterMemberRemoved(agency({ totalAgents: 0 }), 'a').totalAgents).toBe(0);
    expect(agencyAfterMemberRemoved(agency({ totalAgents: 3 }), 'a', 7).totalAgents).toBe(7);
  });

  it('admin rights are granted and taken away', () => {
    expect(withAdmin(['a'], 'b', true)).toEqual(['a', 'b']);
    expect(withAdmin(['a', 'b'], 'a', false)).toEqual(['b']);
    expect(isMemberAdmin(['a'], 'a')).toBe(true);
    expect(isMemberAdmin(undefined, 'a')).toBe(false);
  });
});

describe('gradients', () => {
  it('a stored preset (class string or id) gives its CSS; anything else the default', () => {
    expect(presetGradientCss(GRADIENT_PRESETS[1].gradient)).toBe(GRADIENT_PRESETS[1].css);
    expect(presetGradientCss('sunset')).toBe(GRADIENT_PRESETS[1].css);
    expect(presetGradientCss('nope')).toBeNull();
    expect(resolveGradientCss(undefined)).toBe(DEFAULT_GRADIENT_CSS);
  });
});

describe('coupons', () => {
  it('tells a registration coupon from an invitation code', () => {
    expect(isAgentCouponCode(normalizeJoinCode(' drh-1a2b3c4d '))).toBe(true);
    expect(isAgentCouponCode('AGY-TIRANA-ABC123')).toBe(false);
  });

  it('known refusal codes have their own message; others use the server\'s', () => {
    expect(redeemErrorMessage('COUPON_EXPIRED')?.defaultValue).toMatch(/expired/);
    expect(redeemErrorMessage('SOMETHING')).toBeNull();
    expect(managementRedeemError('COUPON_NOT_FOUND')?.key).toBe('common:ui.agencyManagementSection.couponNotFoundPleaseVerify');
    expect(managementRedeemError(undefined)).toBeNull();
  });

  it('merges coupon counts, keeping what the update leaves out', () => {
    expect(mergePromotionCoupons({ monthly: 5, available: 3, used: 2 }, { available: 2 })).toMatchObject({ monthly: 5, available: 2, used: 2 });
  });

  it('a redeemed coupon gives the plan and agency, keeping usage counters', () => {
    const user = userAfterCouponRedeem({ activeListingsCount: 4 }, {
      subscription: { tier: 'pro', status: 'active', listingsLimit: 30, expiresAt: '2027-01-01' },
      agency: { id: 'ag1', name: 'Alba' },
    }, 'now');
    expect(user).toMatchObject({ agencyId: 'ag1', agencyName: 'Alba', subscription: { tier: 'pro', activeListingsCount: 4, agentCount: 0 } });
    expect(userAfterCouponRedeem(undefined, {}, 'now')).toBeNull();
  });
});

describe('agency management', () => {
  it('who counts as an agent', () => {
    expect(isAgentUser({ role: 'agent' })).toBe(true);
    expect(isAgentUser({ availableRoles: ['buyer', 'agent'] })).toBe(true);
    expect(isAgentUser({ licenseNumber: 'L1' })).toBe(true);
    expect(isAgentUser({ role: 'buyer' })).toBe(false);
  });

  it('the coupon format and plan errors', () => {
    expect(AGENT_COUPON_FORMAT.test('ABCDE-12345678')).toBe(true);
    expect(AGENT_COUPON_FORMAT.test('ABC-1234')).toBe(false);
    expect(isSubscriptionError('Pro required to join')).toBe(true);
    expect(isSubscriptionError('Invalid code')).toBe(false);
  });

  it('the current agency: one just joined first, the placeholder shown translated', () => {
    expect(currentAgencyStatus('Independent Agent', undefined, 'Agjent i pavarur')).toEqual({ label: 'Agjent i pavarur', isIndependent: true });
    expect(currentAgencyStatus('Alba', undefined, 'x')).toEqual({ label: 'Alba', isIndependent: false });
    expect(currentAgencyStatus(null, 'Besa', 'x')).toEqual({ label: 'Besa', isIndependent: false });
  });

  it('pending requests, their agency and when they were sent', () => {
    const list = [
      { _id: '1', status: 'pending' as const, agencyId: { name: 'Alba' }, requestedAt: '2026-01-02' },
      { _id: '2', status: 'rejected' as const, agencyId: 'ag2', createdAt: '2026-01-01' },
    ];
    expect(pendingAgentRequests(list).map(r => r._id)).toEqual(['1']);
    expect(pendingAgentRequests(undefined)).toEqual([]);
    expect(requestAgencyName(list[0])).toBe('Alba');
    expect(requestAgencyName(list[1])).toBeUndefined();
    expect(requestSentAt(list[1])).toBe('2026-01-01');
  });
});

describe('directory', () => {
  const list = [
    { name: 'Besa', totalProperties: 2, totalAgents: 9, yearsInBusiness: 1 },
    { name: 'Alba', totalProperties: 40, totalAgents: 1, yearsInBusiness: 12 },
  ];

  it('sorts by each order without changing the input', () => {
    expect(sortAgencies(list, 'properties')[0].name).toBe('Alba');
    expect(sortAgencies(list, 'agents')[0].name).toBe('Besa');
    expect(sortAgencies(list, 'years')[0].name).toBe('Alba');
    expect(sortAgencies(list, 'name').map(a => a.name)).toEqual(['Alba', 'Besa']);
    expect(list[0].name).toBe('Besa');
    expect(isDirectorySort('agents')).toBe(true);
    expect(isDirectorySort('price')).toBe(false);
  });

  it('totals and leaders (zeros for an empty list)', () => {
    expect(directoryTotals(list)).toEqual({ totalAgents: 10, totalProperties: 42 });
    expect(directoryLeaders(list)).toEqual({ mostProperties: 40, mostAgents: 9, mostExperience: 12 });
    expect(directoryLeaders([])).toEqual({ mostProperties: 0, mostAgents: 0, mostExperience: 0 });
  });

  it('medals and banners by rank', () => {
    expect([0, 1, 2, 3].map(rankMedal)).toEqual(['medal1', 'medal2', 'medal3', null]);
    expect(rankBannerCss(9)).toBe(rankBannerCss(20));
    expect(rankBannerCss(0)).not.toBe(rankBannerCss(9));
  });
});

describe('enterprise plan and checkout', () => {
  const products = [{ productId: 'seller_pro', name: 'Pro' }, { productId: 'seller_enterprise_monthly', name: 'Enterprise', price: 99, billingPeriod: 'monthly' }];

  it('finds the Enterprise product by id or name, else the fallback', () => {
    expect(findEnterpriseProduct(products)?.productId).toBe('seller_enterprise_monthly');
    expect(enterprisePlanFrom(products)).toEqual({ name: 'Enterprise', price: 99, interval: 'month', productId: 'seller_enterprise_monthly' });
    expect(enterprisePlanFrom([])).toBe(DEFAULT_ENTERPRISE_PLAN);
    expect(enterprisePlanFrom([{ name: 'enterprise' }], DEFAULT_CHECKOUT_PLAN).productId).toBe('seller_enterprise_yearly');
  });

  it('the price after a percentage coupon, never below zero', () => {
    expect(discountedPrice(1000, 25)).toBe(750);
    expect(discountedPrice(1000, undefined)).toBe(1000);
    expect(discountedPrice(1000, 150)).toBe(0);
  });

  it('an active Enterprise plan skips payment', () => {
    expect(canSkipAgencyPayment({ subscription: { tier: 'agency_owner' }, subscriptionStatus: 'grace' })).toBe(true);
    expect(canSkipAgencyPayment({ subscriptionPlan: 'Enterprise yearly', subscriptionStatus: 'expired' })).toBe(false);
    expect(canSkipAgencyPayment({ subscriptionPlan: 'pro', subscriptionStatus: 'active' })).toBe(false);
    expect(canSkipAgencyPayment(null)).toBe(false);
  });

  it('sends the years as a number', () => {
    expect(agencyForCreate({ name: 'A', yearsInBusiness: '7' }).yearsInBusiness).toBe(7);
    expect(agencyForCreate({ name: 'A', yearsInBusiness: '' }).yearsInBusiness).toBeUndefined();
  });

  it('says where the agent codes went', () => {
    expect(agencyCreatedMessage('Alba')).toBe('Your agency "Alba" has been created successfully!');
    expect(agencyCreatedMessage('Alba', { generated: true, emailSent: true })).toMatch(/sent to your email/);
    expect(agencyCreatedMessage('Alba', { generated: true, codes: [{ code: 'A' }, { code: 'B' }] })).toMatch(/A, B$/);
  });
});

describe('edit form', () => {
  const form = (over: Partial<ReturnType<typeof emptyEditForm>>) => ({ ...emptyEditForm(), name: 'Alba', ...over });

  it('checks name, description, email, phone and links in order', () => {
    expect(validateEditForm(form({ name: ' ' }))).toEqual({ reason: 'nameRequired' });
    expect(validateEditForm(form({ name: 'A' }))).toEqual({ reason: 'nameTooShort' });
    expect(validateEditForm(form({ description: 'x'.repeat(5001) }))).toEqual({ reason: 'descriptionTooLong' });
    expect(validateEditForm(form({ email: 'nope' }))).toEqual({ reason: 'invalidEmail' });
    expect(validateEditForm(form({ phone: '12' }))).toEqual({ reason: 'invalidPhone' });
    expect(validateEditForm(form({ instagramUrl: 'instagram' }))).toEqual({ reason: 'invalidUrl', field: 'Instagram' });
    expect(validateEditForm(form({ phone: '+355 69 123 4567', website: 'https://a.al' }))).toBeNull();
  });

  it('trims text and drops empty list entries; reads an agency in', () => {
    const clean = sanitizeEditForm(form({ name: ' Alba ', languages: ['en', ' '] }));
    expect(clean).toMatchObject({ name: 'Alba', languages: ['en'] });
    expect(editFormFromAgency(agency({ city: 'Tirana' })).city).toBe('Tirana');
  });
});

describe('stats', () => {
  it('ranks members by sales, sold count and rating', () => {
    const ranked = rankMembers([member('low', { totalSalesValue: 1 }), member('top', { propertiesSold: 3 })]);
    expect(ranked.map(m => m.id)).toEqual(['top', 'low']);
    expect(rankBadge(0).icon).toBe('trophy');
    expect(rankBadge(5)).toMatchObject({ icon: null, text: '#6' });
  });

  it('splits listings by status and type (no type counts as sale)', () => {
    const props = [prop({ status: 'active' }), prop({ status: 'sold', listingType: 'rent' }), prop({ status: 'rented' })];
    expect(splitByStatus(props).sold).toHaveLength(1);
    expect(countListingTypes(props)).toEqual({ sale: 2, rent: 1 });
    expect(filterByListingType(props, 'rent')).toHaveLength(1);
  });

  it('works sales stats out from sold listings when the server sends none', () => {
    const now = Date.parse('2026-12-01');
    const sold = [prop({ price: 100, soldAt: now - 1000 }), prop({ price: 300, soldAt: now - 2 * 365 * 24 * 3600 * 1000 })];
    expect(salesStats(undefined, sold, now)).toEqual({ salesLast12Months: 1, totalSales: 2, minPrice: 100, maxPrice: 300, averagePrice: 200 });
    expect(salesStats({ totalSales: 9 } as AgencyDetail['salesStats'], sold, now).totalSales).toBe(9);
  });

  it('paragraphs and map positions', () => {
    expect(descriptionParagraphs('a\n\nb\nc')).toEqual(['a', 'b', 'c']);
    expect(hasMapPosition(0, 0)).toBe(false);
    expect(hasMapPosition(41.3, 19.8)).toBe(true);
  });
});

describe('geocoding', () => {
  it('builds the query with the country code, or none when too short', () => {
    expect(geocodeQuery('Tirana', 'Albania')).toEqual({ query: 'Tirana, Albania', countryCode: 'AL' });
    expect(geocodeQuery('', 'X')).toBeNull();
    expect(firstHitPosition([{ lat: '1.5', lon: '2' }])).toEqual({ lat: 1.5, lng: 2 });
    expect(firstHitPosition([])).toBeNull();
  });
});
