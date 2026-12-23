import { describe, it, expect } from 'vitest';
import { messageOf } from '../domain/errorMessage';
import { adminKeys } from '../data/adminKeys';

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
