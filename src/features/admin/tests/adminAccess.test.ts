import { describe, expect, it } from 'vitest';
import { adminAccess } from '@/src/features/admin/domain/adminAccess';

describe('adminAccess', () => {
  it('needs a token, then a loaded user, then an admin role', () => {
    expect(adminAccess(false, { role: 'admin' })).toBe('notAuthenticated');
    expect(adminAccess(true, null)).toBe('checking');
    expect(adminAccess(true, { role: 'buyer' })).toBe('adminAccessRequired');
    expect(adminAccess(true, {})).toBe('adminAccessRequired');
    expect(adminAccess(true, { role: 'admin' })).toBe('authorized');
    expect(adminAccess(true, { role: 'super_admin' })).toBe('authorized');
  });
});
