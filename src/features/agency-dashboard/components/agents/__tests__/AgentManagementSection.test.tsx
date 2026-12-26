import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmationProvider } from '@/src/shared/hooks/useConfirmation';
import AgentManagementSection from '../AgentManagementSection';

const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
vi.mock('react-i18next', async (original) => {
  const text = (key: string, given?: string | { name?: string; defaultValue?: string }) => {
    const options = typeof given === 'object' ? given : { defaultValue: given };
    return (options.defaultValue ?? key).replace('{{name}}', options.name ?? '');
  };
  return { ...(await original<object>()), useTranslation: () => ({ t: text }) };
});
vi.mock('../InviteAgentPanel', () => ({ default: () => null }));

const OWNER = { id: 'o', name: 'The Owner', joinedAt: undefined, isActive: true, canRemove: false };
const MEMBER = { id: 'm', name: 'Second Agent', joinedAt: '2026-12-26', isActive: true, canRemove: true };
let team = [OWNER, MEMBER];
let refuse = false;

const show = () => {
  team = [OWNER, MEMBER];
  apiRequest.mockImplementation(async (path: string, options?: { method?: string }) => {
    if (options?.method === 'DELETE') {
      if (refuse) throw new Error('Only the owner can remove an agency admin');
      team = [OWNER];
      return {};
    }
    return path.includes('agency-dashboard') ? { agents: team } : { agency: { _id: 'a', name: 'My agency' } };
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><ConfirmationProvider><AgentManagementSection agencyId="a" /></ConfirmationProvider></QueryClientProvider>);
};
const removals = () => apiRequest.mock.calls.filter(([, options]) => options?.method === 'DELETE');
const askToRemove = async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Remove Second Agent' }));
  return screen.findByRole('dialog');
};

describe('the team in the agency dashboard', () => {
  beforeEach(() => { apiRequest.mockReset(); refuse = false; });

  it('offers to remove members only, and never shows an invalid date', async () => {
    show();
    expect(await screen.findByRole('button', { name: 'Remove Second Agent' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Remove The Owner' })).toBeNull();
    expect(screen.queryByText('Invalid Date')).toBeNull();
  });

  it('asks first, then takes the agent off the list', async () => {
    show();
    fireEvent.click(within(await askToRemove()).getByRole('button', { name: 'Cancel' }));
    expect(removals()).toHaveLength(0);
    fireEvent.click(within(await askToRemove()).getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(screen.queryByText('Second Agent')).toBeNull());
    expect(removals()[0][0]).toBe('/agencies/a/agents/m');
  });

  it('says why when it did not work', async () => {
    refuse = true;
    show();
    fireEvent.click(within(await askToRemove()).getByRole('button', { name: 'Remove' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Only the owner can remove an agency admin');
    expect(screen.getByText('Second Agent')).toBeInTheDocument();
  });
});
