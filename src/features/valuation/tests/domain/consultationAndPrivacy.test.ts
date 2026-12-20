import { describe, it, expect } from 'vitest';
import { emptyConsultation, toConsultationBody, validateConsultation } from '../../domain/consultationForm';
import { safeEventProps } from '../../domain/analyticsEvents';
import { withoutLocationDetail } from '../../domain/localHistory';
import { toPayload, validateAction } from '../../domain/referralActions';

const filled = () => ({
  ...emptyConsultation('en', 'within-6-months'), fullName: 'Ana', email: 'ana@example.com', agentIds: ['a1'],
  shareProperty: true, shareContact: true,
});

describe('consultation form', () => {
  it('starts with every consent unticked', () => {
    const d = emptyConsultation('en');
    expect([d.shareProperty, d.shareContact, d.shareExactAddress, d.marketing]).toEqual([false, false, false, false]);
  });

  it('requires both sharing consents but never marketing', () => {
    expect(validateConsultation({ ...filled(), shareProperty: false })?.field).toBe('shareProperty');
    expect(validateConsultation({ ...filled(), shareContact: false })?.field).toBe('shareContact');
    expect(validateConsultation(filled())).toBeNull();
  });

  it('limits recipients to one to three and needs a phone for phone contact', () => {
    expect(validateConsultation({ ...filled(), agentIds: [] })?.field).toBe('agentIds');
    expect(validateConsultation({ ...filled(), agentIds: ['a', 'b', 'c', 'd'] })?.field).toBe('agentIds');
    expect(validateConsultation({ ...filled(), contactMethod: 'whatsapp' })?.field).toBe('phone');
  });

  it('sends marketing consent separately with the consent version', () => {
    const body = toConsultationBody({ ...filled(), marketing: false }, 'v1') as { consent: Record<string, unknown> };
    expect(body.consent).toEqual({ shareProperty: true, shareContact: true, shareExactAddress: false, marketing: false, version: 'v1' });
  });
});

describe('privacy', () => {
  it('keeps only coarse analytics properties', () => {
    const out = safeEventProps({ countryCode: 'MK', email: 'a@b.c', address: 'Street 1', lat: 41.1, status: 'x@y', count: 7.6, propertyType: '0712345678' });
    expect(out).toEqual({ countryCode: 'MK', count: 8 });
  });

  it('removes address and coordinates from device history entries', () => {
    const entry = withoutLocationDetail({ address: 'Partizanska 1', lat: 41, lng: 21, city: 'Skopje', estimatedValue: 1 });
    expect(entry).toEqual({ city: 'Skopje', estimatedValue: 1 });
  });
});

describe('referral step details', () => {
  const now = new Date('2026-12-15T00:00:00Z');
  it('needs a valid price and a past date to report a sale', () => {
    expect(validateAction('SOLD_REPORTED', {}, now)?.field).toBe('salePrice');
    expect(validateAction('SOLD_REPORTED', { salePrice: '150.000,00' }, now)?.field).toBe('salePrice');
    expect(validateAction('SOLD_REPORTED', { salePrice: '150000', saleDate: '2027-01-01' }, now)?.key).toBe('v2.opportunities.errors.future');
    expect(validateAction('SOLD_REPORTED', { salePrice: '150000,50', saleDate: '2026-11-30' }, now)).toBeNull();
    expect(toPayload({ salePrice: '150000,50', saleDate: '2026-11-30' })).toEqual({ salePrice: '150000.50', saleDate: '2026-11-30' });
  });

  it('accepts only a listing id when linking a listing', () => {
    expect(validateAction('PROPERTY_LISTED', { listingId: 'abc' }, now)?.field).toBe('listingId');
    expect(validateAction('PROPERTY_LISTED', { listingId: '0123456789abcdef01234567' }, now)).toBeNull();
    expect(validateAction('ACCEPTED', {}, now)).toBeNull();
  });
});

describe('referral card steps', () => {
  it('shows the next step forward, keeps Decline next to Accept, and folds the rest away', async () => {
    const { splitActions } = await import('../../domain/referralActions');
    expect(splitActions(['ACCEPTED', 'DECLINED'])).toEqual({ primary: 'ACCEPTED', secondary: ['DECLINED'], more: [] });
    expect(splitActions(['CONTACTED', 'LOST', 'DISPUTED', 'SOLD_REPORTED', 'CONSULTATION_SCHEDULED']))
      .toEqual({ primary: 'CONTACTED', secondary: [], more: ['LOST', 'DISPUTED', 'SOLD_REPORTED', 'CONSULTATION_SCHEDULED'] });
    expect(splitActions(['LOST'])).toEqual({ primary: null, secondary: [], more: ['LOST'] });
  });
});
