/** The become-an-agent dialog: phone-only for sellers, the full form for agents, Esc to close. */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AgentLicenseModal from '../presentation/components/agentLicense/AgentLicenseModal';

vi.mock('@/src/features/agencies', () => ({
  agencyKeys: { list: (f: unknown) => ['agencies', 'list', f] },
  getAgencies: vi.fn().mockResolvedValue({ agencies: [{ _id: 'g1', name: 'Tirana Homes', city: 'Tirana' }] }),
}));

const renderModal = (props: Partial<React.ComponentProps<typeof AgentLicenseModal>> = {}) => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AgentLicenseModal isOpen onClose={onClose} onSubmit={onSubmit} {...props} />
    </QueryClientProvider>,
  );
  return { onSubmit, onClose };
};

describe('agent licence dialog', () => {
  it('phone only: asks for a valid number, then sends it', async () => {
    const { onSubmit, onClose } = renderModal({ phoneOnly: true, currentPhone: '+38344123456' });
    expect(screen.getByRole('dialog').getAttribute('aria-labelledby')).toBe('agent-license-modal-title');
    const phone = screen.getByRole('textbox') as HTMLInputElement;
    fireEvent.change(phone, { target: { value: '12' } });
    fireEvent.click(screen.getByText('modals:agentLicense.saveAndContinue'));
    expect((await screen.findByRole('alert')).textContent).toContain('modals:agentLicense.invalidPhone');
    fireEvent.change(phone, { target: { value: '44123456' } });
    fireEvent.click(screen.getByText('modals:agentLicense.saveAndContinue'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith({ licenseNumber: '', phone: '+38344123456' }));
    expect(onClose).toHaveBeenCalled();
  });

  it('a licence needs its country', async () => {
    const { onSubmit } = renderModal({ currentPhone: '+38344123456' });
    fireEvent.change(document.getElementById('licenseNumber')!, { target: { value: 'XK-1' } });
    fireEvent.click(screen.getByText('modals:agentLicense.verifyAndBecomeAgent'));
    expect((await screen.findByRole('alert')).textContent).toContain('modals:agentLicense.countryRequired');
    fireEvent.change(document.getElementById('licenseCountry')!, { target: { value: 'XK' } });
    fireEvent.click(screen.getByText('modals:agentLicense.verifyAndBecomeAgent'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ licenseNumber: 'XK-1', licenseCountry: 'XK', phone: '+38344123456', languages: ['English'] })));
  });

  it('a Pro agent can pick an agency, which needs its invitation code', async () => {
    const { onSubmit } = renderModal({ currentPhone: '+38344123456', hasProSubscription: true });
    await screen.findByText('Tirana Homes (Tirana)');
    fireEvent.change(document.getElementById('agencySelect')!, { target: { value: 'g1' } });
    fireEvent.click(screen.getByText('modals:agentLicense.verifyAndBecomeAgent'));
    expect((await screen.findByRole('alert')).textContent).toContain('modals:agentLicense.invitationCodeRequired');
    fireEvent.change(document.getElementById('agencyInvitationCode')!, { target: { value: 'abc' } });
    fireEvent.click(screen.getByText('modals:agentLicense.verifyAndBecomeAgent'));
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ selectedAgencyId: 'g1', agencyInvitationCode: 'ABC' })));
  });

  it('Esc and the named close button close it', () => {
    const { onClose } = renderModal();
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'common:close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
