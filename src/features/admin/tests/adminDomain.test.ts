import { describe, it, expect } from 'vitest';
import { messageOf } from '../domain/errorMessage';
import { adminKeys } from '../data/adminKeys';
import { parseCoordinate, parseZoom, emptyDraft, DEFAULT_ZOOM } from '../domain/villaDestinationDraft';
import { fieldsOf, textOf, EMAIL_PREVIEW_DEFAULTS } from '../domain/siteSettingsFields';

describe('messageOf', () => {
  it('reads the message of an Error or an error-shaped object', () => {
    expect(messageOf(new Error('Nope'))).toBe('Nope');
    expect(messageOf({ message: 'Server said no', statusCode: 400 })).toBe('Server said no');
  });

  it('gives an empty text when there is no message, so the caller falls back', () => {
    expect(messageOf(undefined)).toBe('');
    expect(messageOf(null)).toBe('');
    expect(messageOf('a string')).toBe('');
    expect(messageOf({ message: 42 })).toBe('');
    expect(messageOf({}) || 'Fallback').toBe('Fallback');
  });
});

describe('adminKeys keep the shapes the two old factories used', () => {
  it('feature keys', () => {
    expect(adminKeys.users()).toEqual(['admin', 'users']);
    expect(adminKeys.usersList({ page: 2 })).toEqual(['admin', 'users', 'list', { filters: { page: 2 } }]);
    expect(adminKeys.discountCodes()).toEqual(['admin', 'discountCodes']);
    expect(adminKeys.dashboardStats()).toEqual(['admin', 'dashboardStats']);
  });

  it('the entries that came from the shared queryKeys', () => {
    expect(adminKeys.residences()).toEqual(['admin', 'residences', {}]);
    expect(adminKeys.residencesAll()).toEqual(['admin', 'residences']);
    expect(adminKeys.residenceCodes({ status: 'unused' })).toEqual(['admin', 'residence-codes', { status: 'unused' }]);
    expect(adminKeys.agencyResidenceAllowance('a1')).toEqual(['admin', 'agencyResidenceAllowance', 'a1']);
    expect(adminKeys.alertSettings()).toEqual(['admin', 'alert-settings']);
    expect(adminKeys.superAdminStatus()).toEqual(['admin', 'super-admin-status']);
    expect(adminKeys.archivedListings()).toEqual(['admin', 'archived-listings', {}]);
  });

  it('the new stats keys sit under admin', () => {
    expect(adminKeys.pendingLicenses()).toEqual(['admin', 'pendingLicenses']);
    expect(adminKeys.heatmap('week')).toEqual(['admin', 'heatmap', 'week']);
  });
});

describe('villa destination draft', () => {
  it('reads a coordinate, keeping empty and half-typed values apart from 0', () => {
    expect(parseCoordinate('42.5')).toBe(42.5);
    expect(parseCoordinate('0')).toBe(0);
    expect(parseCoordinate('')).toBeNull();
    expect(parseCoordinate('  ')).toBeNull();
    expect(parseCoordinate('-')).toBeNull();
  });

  it('keeps the zoom within the tiles Leaflet has, else the default', () => {
    expect(parseZoom('15')).toBe(15);
    expect(parseZoom('0')).toBe(DEFAULT_ZOOM);
    expect(parseZoom('21')).toBe(DEFAULT_ZOOM);
    expect(parseZoom('x')).toBe(DEFAULT_ZOOM);
  });

  it('starts an empty draft at the given order, active, zoom 12', () => {
    const d = emptyDraft(3);
    expect(d.displayOrder).toBe('3');
    expect(d.isActive).toBe(true);
    expect(d.zoom).toBe('12');
    expect(d.lat).toBe('');
  });
});

describe('site settings fields', () => {
  it('reads settings and groups by field name, empty when missing', () => {
    expect(fieldsOf(null)).toEqual({});
    expect(fieldsOf('x')).toEqual({});
    expect(textOf({ companyName: 'Co' }, 'companyName')).toBe('Co');
    expect(textOf({ socialLinks: {} }, 'facebook')).toBe('');
    expect(textOf(undefined, 'facebook')).toBe('');
  });

  it('has a fallback for every brand colour in both themes', () => {
    const keys = ['primary', 'primaryDark', 'accent', 'text', 'textMuted', 'background', 'backgroundAlt'];
    expect(Object.keys(EMAIL_PREVIEW_DEFAULTS.light)).toEqual(keys);
    expect(Object.keys(EMAIL_PREVIEW_DEFAULTS.dark)).toEqual(keys);
  });
});
