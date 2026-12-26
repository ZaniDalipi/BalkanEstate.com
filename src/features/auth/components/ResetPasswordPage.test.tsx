import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ResetPasswordPage from './ResetPasswordPage';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string, fallback?: string) => (typeof fallback === 'string' ? fallback : key) }),
}));
const api = vi.hoisted(() => ({ resetPassword: vi.fn() }));
vi.mock('@/services/apiService', async (original) => ({ ...(await original<object>()), ...api }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: {}, dispatch: vi.fn() }) }));

const field = (id: string): HTMLInputElement => document.getElementById(id) as HTMLInputElement;
const typeBoth = (value: string): void => ['password', 'confirmPassword'].forEach((id) => fireEvent.change(field(id), { target: { value } }));

describe('Setting a new password from the email link', () => {
  beforeEach(() => {
    api.resetPassword.mockReset().mockResolvedValue({ id: '1' });
    window.history.replaceState(null, '', '/reset-password?token=abc');
    render(<MemoryRouter><ResetPasswordPage /></MemoryRouter>);
  });

  it('says at the field that the password is too long, and sends it once it is shorter', async () => {
    typeBoth('Vrt-Kuca-7!Zid'.repeat(6));
    expect(screen.getByRole('alert').textContent).toMatch(/^Password is too long/);
    fireEvent.submit(field('password').form as HTMLFormElement);
    expect(api.resetPassword).not.toHaveBeenCalled();

    typeBoth('Vrt-Kuca-7!Zid');
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.submit(field('password').form as HTMLFormElement);
    await waitFor(() => expect(api.resetPassword).toHaveBeenCalledWith('abc', 'Vrt-Kuca-7!Zid'));
  });
});
