/** The credentials section for the agent themself: add with checks, remove, and submit a licence. */
import React, { useState } from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Credential } from '../domain/credential';
import CredentialsSection from '../presentation/components/CredentialsSection';

const api = vi.hoisted(() => ({
  addCredential: vi.fn(),
  updateCredential: vi.fn(),
  deleteCredential: vi.fn(),
  openPrivateDocument: vi.fn(),
  submitLicense: vi.fn(),
  getLicenseFormatHint: vi.fn(),
}));
vi.mock('../data/credentialApi', () => api);
vi.mock('../data/licenseApi', () => api);

const saved: Credential = {
  id: 'c1', type: 'license', title: 'Realtor License', issuer: 'Chamber', status: 'verified', isPublic: true, createdAt: '', updatedAt: '',
};

const Harness: React.FC<{ initial: Credential[]; licenseStatus?: 'none' | 'rejected'; onLicenseSubmitted?: () => void }> = ({ initial, ...rest }) => {
  const [list, setList] = useState(initial);
  return (
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CredentialsSection credentials={list} isOwner onCredentialsChange={setList} {...rest} />
    </QueryClientProvider>
  );
};

beforeEach(() => Object.values(api).forEach(fn => fn.mockReset()));

describe('credentials section (owner)', () => {
  it('shows why a credential can’t be saved, then adds it with ISO dates', async () => {
    api.addCredential.mockResolvedValue({ ...saved, id: 'c2', type: 'certification', title: 'Valuer', issuer: 'RICS' });
    render(<Harness initial={[]} />);
    fireEvent.click(screen.getByText('profilePage.credentials.empty.description'));
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    fireEvent.change(screen.getByLabelText(/profilePage.credentials.form.title/), { target: { value: 'Va' } });
    fireEvent.change(screen.getByLabelText(/profilePage.credentials.form.issuingOrganization/), { target: { value: 'RICS' } });
    fireEvent.submit(dialog.querySelector('form')!);
    expect((await screen.findByRole('alert')).textContent).toContain('profilePage.credentials.validation.titleMinLength');
    expect(api.addCredential).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/profilePage.credentials.form.title/), { target: { value: 'Valuer' } });
    fireEvent.change(screen.getByLabelText(/profilePage.credentials.form.issueDate/), { target: { value: '05032024' } });
    fireEvent.submit(dialog.querySelector('form')!);
    await waitFor(() => expect(api.addCredential).toHaveBeenCalledTimes(1));
    expect(api.addCredential.mock.calls[0][0]).toMatchObject({ type: 'certification', title: 'Valuer', issuer: 'RICS', issueDate: '2024-03-05', expiryDate: '', isPublic: true });
    expect(await screen.findByText('Valuer')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('Esc closes the dialog', () => {
    render(<Harness initial={[]} />);
    fireEvent.click(screen.getByText('profilePage.credentials.empty.description'));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('removes a credential', async () => {
    api.deleteCredential.mockResolvedValue(undefined);
    render(<Harness initial={[saved]} />);
    fireEvent.click(screen.getByRole('button', { name: 'profilePage.credentials.delete' }));
    await waitFor(() => expect(screen.queryByText('Realtor License')).toBeNull());
    expect(api.deleteCredential).toHaveBeenCalledWith('c1');
  });

  it('submits a licence with its country and shows the format hint', async () => {
    api.getLicenseFormatHint.mockResolvedValue({ countryCode: 'AL', formatHint: 'AL-0000', supportedCountries: [] });
    api.submitLicense.mockResolvedValue({});
    const onLicenseSubmitted = vi.fn();
    render(<Harness initial={[]} licenseStatus="none" onLicenseSubmitted={onLicenseSubmitted} />);
    fireEvent.click(screen.getByText('profilePage.credentials.license.submitLicense'));
    fireEvent.change(screen.getByLabelText('profilePage.credentials.license.country'), { target: { value: 'AL' } });
    expect(await screen.findByPlaceholderText('AL-0000')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('profilePage.credentials.license.licenseNumber'), { target: { value: ' AL-1234 ' } });
    fireEvent.click(screen.getByText('profilePage.credentials.license.submit'));
    await waitFor(() => expect(onLicenseSubmitted).toHaveBeenCalled());
    expect(api.submitLicense).toHaveBeenCalledWith({ licenseNumber: 'AL-1234', country: 'AL' });
    expect(screen.getByText('profilePage.credentials.license.submitted')).toBeTruthy();
  });
});
