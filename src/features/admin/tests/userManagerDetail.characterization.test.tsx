/**
 * Characterization of the admin user view and edit windows before their
 * split: markup (snapshots) for an agent with a pending licence and for a
 * buyer, the licence approve/reject requests and re-open, and the edit form.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { User } from '@/src/features/admin/domain/adminUser';
import type { UserEditForm } from '@/src/features/admin/presentation/hooks/useUserManager';

const license = vi.hoisted(() => ({ approveLicense: vi.fn(), rejectLicense: vi.fn() }));
vi.mock('@/src/features/admin/data/licenseAdminApi', () => license);
vi.mock('@/src/features/admin/presentation/components/user-detail/SubscriptionPanel', () => ({
  default: ({ viewingUser }: { viewingUser: User }) => <div data-testid={`subscription-${viewingUser._id}`} />,
}));
vi.mock('@/src/features/admin/presentation/components/user-detail/SubscriptionEditPanel', () => ({
  default: ({ editingUser }: { editingUser: User }) => <div data-testid={`subscription-edit-${editingUser._id}`} />,
}));
vi.mock('@/src/features/admin/presentation/components/roles/RoleSelect', () => ({
  RoleSelect: ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
    <select data-testid="role" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="buyer">buyer</option><option value="agent">agent</option>
    </select>
  ),
}));

import UserManagerDetail from '@/src/features/admin/presentation/components/UserManagerDetail';

const agent: User = {
  _id: 'u1', name: 'Ana Agent', email: 'ana@example.test', phone: '+38269111222', role: 'agent', city: 'Budva', country: 'Montenegro',
  isSubscribed: true, isEmailVerified: true, licenseNumber: 'ME-123', licenseCountry: 'Montenegro', licenseVerified: false,
  licenseStatus: 'pending', agencyName: 'Adriatic Homes', createdAt: '2026-01-05T10:00:00Z', lastLogin: '2026-03-01T09:00:00Z',
} as User;
const buyer: User = { _id: 'u2', name: 'Bo Buyer', email: 'bo@example.test', role: 'buyer', isSubscribed: false, isEmailVerified: false, createdAt: '2026-02-01T10:00:00Z' } as User;
const form: UserEditForm = {
  name: 'Ana Agent', email: 'ana@example.test', phone: '+38269111222', city: 'Budva', country: 'Montenegro', role: 'agent',
  licenseNumber: 'ME-123', licenseVerified: false, isEmailVerified: true, isSubscribed: true, subscriptionPlan: '', subscriptionStatus: '',
  agencyName: 'Adriatic Homes', isEnterpriseTier: false,
};

const props = (over: Partial<React.ComponentProps<typeof UserManagerDetail>> = {}) => ({
  isDetailModalOpen: false, setIsDetailModalOpen: vi.fn(), viewingUser: agent,
  isEditModalOpen: false, setIsEditModalOpen: vi.fn(), editingUser: agent,
  editForm: form, setEditForm: vi.fn(), handleUpdateUser: vi.fn((e: React.FormEvent) => e.preventDefault()), handleEditUser: vi.fn(),
  formatDate: (d: string) => `date(${d})`, formatDateTime: (d: string) => `datetime(${d})`, getRoleBadgeColor: (r: string) => `badge-${r}`,
  onUserUpdated: vi.fn(), editError: null, ...over,
});

afterEach(() => { vi.clearAllMocks(); vi.useRealTimers(); });

describe('UserManagerDetail (characterization)', () => {
  it('renders nothing when both windows are closed', () => {
    expect(render(<UserManagerDetail {...props()} />).container.innerHTML).toBe('');
  });

  it.each([['an agent with a pending licence', agent], ['a buyer', buyer]])('view window: %s', (_n, user) => {
    const { container } = render(<UserManagerDetail {...props({ isDetailModalOpen: true, viewingUser: { ...user } })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it.each([['approve', 'approveLicense', 'verified'], ['reject', 'rejectLicense', 'rejected']] as const)(
    'licence %s: the request, then the window closes and reopens', async (word, fn, status) => {
      vi.useFakeTimers();
      license[fn].mockResolvedValue({});
      const user = { ...agent };
      const p = props({ isDetailModalOpen: true, viewingUser: user });
      render(<UserManagerDetail {...p} />);
      fireEvent.click(screen.getByText(`userDetail.${word}License`));
      await act(async () => { await Promise.resolve(); });
      expect(license[fn]).toHaveBeenCalledWith('u1');
      expect(user.licenseStatus).toBe(status);
      expect(p.setIsDetailModalOpen).toHaveBeenLastCalledWith(false);
      act(() => { vi.advanceTimersByTime(100); });
      expect(p.setIsDetailModalOpen).toHaveBeenLastCalledWith(true);
    });

  it('view window: edit and close', () => {
    const p = props({ isDetailModalOpen: true });
    render(<UserManagerDetail {...p} />);
    fireEvent.click(screen.getByText('userDetail.editUser'));
    expect(p.setIsDetailModalOpen).toHaveBeenCalledWith(false);
    expect(p.handleEditUser).toHaveBeenCalledWith(agent);
    fireEvent.click(screen.getByText('userDetail.close'));
    expect(p.setIsDetailModalOpen).toHaveBeenLastCalledWith(false);
  });

  it('edit window: markup with an error', () => {
    const { container } = render(<UserManagerDetail {...props({ isEditModalOpen: true, editError: 'Email taken' })} />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.getByRole('alert').textContent).toBe('Email taken');
  });

  it('edit window: every field writes the form; cancel and save', () => {
    const setEditForm = vi.fn();
    const p = props({ isEditModalOpen: true, setEditForm });
    const { container } = render(<UserManagerDetail {...p} />);
    const fields = Array.from(container.querySelectorAll('form input, form select, form textarea')) as HTMLInputElement[];
    const writes = fields.map((el) => {
      setEditForm.mockClear();
      if (el.type === 'checkbox') fireEvent.click(el);
      else if (el.tagName === 'SELECT') fireEvent.change(el, { target: { value: (el as unknown as HTMLSelectElement).options[0].value } });
      else fireEvent.change(el, { target: { value: 'x1' } });
      return setEditForm.mock.calls[0]?.[0] ?? null;
    });
    expect(writes).toMatchSnapshot();
    fireEvent.click(screen.getByText('userDetail.cancel'));
    expect(p.setIsEditModalOpen).toHaveBeenCalledWith(false);
    fireEvent.click(screen.getByText('userDetail.saveChanges'));
    expect(p.handleUpdateUser).toHaveBeenCalled();
  });
});
