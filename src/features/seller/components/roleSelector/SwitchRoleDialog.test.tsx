/** Becoming a seller over the listing form. */
import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole, type User } from '@/types';

vi.unmock('react-i18next');
const { switchRole, dispatch } = vi.hoisted(() => ({ switchRole: vi.fn(), dispatch: vi.fn() }));
vi.mock('@/src/features/auth/api/authApi', async (original) => ({ ...(await original<object>()), switchRole }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: {}, dispatch }) }));
const { default: SwitchRoleDialog } = await import('./SwitchRoleDialog');

const buyer = (more: object = {}) => ({ id: 'u', name: 'Ana', role: 'buyer', phone: '+38970111222', ...more }) as unknown as User;
const onSwitched = vi.fn();
const show = (user: User) => render(<SwitchRoleDialog user={user} onClose={vi.fn()} onSwitched={onSwitched} />);

describe('switching role in the listing form', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => vi.clearAllMocks());

  it('changes a buyer with a phone number at once', async () => {
    switchRole.mockResolvedValue({ id: 'u', role: 'private_seller' });
    show(buyer());
    fireEvent.click(screen.getByRole('button', { name: 'Switch Role' }));
    await waitFor(() => expect(onSwitched).toHaveBeenCalledWith(UserRole.PRIVATE_SELLER));
    expect(dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: { id: 'u', role: 'private_seller' } });
  });

  it('says why when the server refuses, and stays open', async () => {
    switchRole.mockRejectedValue(new Error('Leave your agency first'));
    show(buyer());
    fireEvent.click(screen.getByRole('button', { name: 'Switch Role' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Leave your agency first');
    expect(onSwitched).not.toHaveBeenCalled();
  });

  it('asks for what is missing before sending anything', () => {
    show(buyer({ phone: '' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(switchRole).not.toHaveBeenCalled();
    expect(screen.queryByText('How do you want to post?')).toBeNull();
  });
});
