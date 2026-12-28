/** The team panel of an agency: seats, shared listings, everybody's plan, and giving a code. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { ConfirmationProvider } from '@/src/shared/hooks/useConfirmation';
import { canReceiveCode, inOrder, type Team, type TeamMember } from '../domain/team';

vi.unmock('react-i18next');
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
const { TeamPlans } = await import('../index');

const ENDS = '2027-06-01T12:00:00.000Z';
const person = (userId: string, standing: TeamMember['standing'], more: Partial<TeamMember> = {}): TeamMember =>
  ({ userId, name: `Agent ${userId}`, standing, planEndsAt: null, leaveBy: null, daysLeft: null, adds: 0, posted: 0, ...more });
const teamOf = (more: Partial<Team> = {}): Team => ({
  runs: true, planEndsAt: ENDS, canGiveCodes: true, seats: { total: 5, taken: 2, unusedCodes: 3, codesToMake: 0 },
  listings: { limit: 5530, used: 130, left: 5400, runs: true, renewsAt: ENDS },
  members: [
    person('owner', 'owner', { posted: 100 }), person('pro', 'pro', { adds: 500, posted: 20, planEndsAt: ENDS }), person('month', 'pro', { adds: 30, posted: 10 }),
    person('coded', 'code'), person('seated', 'seat'), person('waits', 'waiting', { daysLeft: 6 }),
  ],
  ...more,
});

const show = () => render(<QueryClientProvider client={createTestQueryClient()}><ConfirmationProvider><TeamPlans agencyId="a" /></ConfirmationProvider></QueryClientProvider>);
const row = (name: string) => screen.getByText(name).closest('li') as HTMLElement;
const confirmCode = async () => fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Give code' }));

describe('who can get a code', () => {
  const [seated, waiting, coded, pro] = [person('1', 'seat'), person('2', 'waiting'), person('3', 'code'), person('4', 'pro')];
  it('is somebody whose Pro ended, with a seat of their own or a free one, from the owner', () => {
    const [free, full] = [teamOf(), teamOf({ seats: { total: 5, taken: 5, unusedCodes: 0, codesToMake: 0 } })];
    expect([seated, waiting, coded, pro].map((member) => canReceiveCode(free, member))).toEqual([true, true, false, false]);
    expect([seated, waiting].map((member) => canReceiveCode(full, member))).toEqual([true, false]);
    expect(canReceiveCode(teamOf({ canGiveCodes: false }), seated)).toBe(false);
    expect(canReceiveCode(teamOf({ runs: false }), seated)).toBe(false);
  });

  it('puts people who need something first', () => {
    expect(inOrder(teamOf().members).map(({ userId }) => userId)).toEqual(['waits', 'seated', 'owner', 'pro', 'month', 'coded']);
  });
});

describe('TeamPlans', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => apiRequest.mockReset());

  it('shows placeholders, then seats, the shared total, and what everybody brought and posted', async () => {
    apiRequest.mockResolvedValue({ data: teamOf() });
    show();
    expect(screen.getByTestId('team-plans-loading')).toBeInTheDocument();
    expect(await screen.findByText('2 of 5 taken')).toBeInTheDocument();
    expect(screen.getByText('5400')).toBeInTheDocument();
    expect(screen.getByText('From agents with Pro: 530')).toBeInTheDocument();
    expect(row('Agent pro')).toHaveTextContent('Own ProPosted for the agency: 20Adds: 500Plan until June 1, 2027');
    expect(row('Agent waits')).toHaveTextContent('Days left: 6');
    expect(row('Agent owner')).not.toHaveTextContent('Adds');
  });

  it('gives a code after asking, and shows the team as it is afterwards', async () => {
    apiRequest.mockResolvedValueOnce({ data: teamOf() });
    show();
    fireEvent.click(within(await waitFor(() => row('Agent seated'))).getByRole('button', { name: 'Give code' }));
    expect(apiRequest).toHaveBeenCalledTimes(1);
    const after = teamOf();
    apiRequest.mockResolvedValue({ data: { ...after, members: after.members.map((one) => (one.userId === 'seated' ? { ...one, standing: 'code' as const } : one)) } });
    await confirmCode();
    expect(await screen.findByText('Agent seated has an agent plan now.')).toBeInTheDocument();
    expect(apiRequest).toHaveBeenCalledWith('/agencies/a/agents/seated/code', expect.objectContaining({ method: 'POST' }));
    expect(within(row('Agent seated')).queryByRole('button')).toBeNull();
  });

  it('says why a code was not given', async () => {
    apiRequest.mockImplementation(async (_path: string, options?: { method?: string }) => {
      if (options?.method === 'POST') throw Object.assign(new Error('no'), { code: 'NO_SEAT' });
      return { data: teamOf() };
    });
    show();
    fireEvent.click(within(await waitFor(() => row('Agent waits'))).getByRole('button', { name: 'Give code' }));
    await confirmCode();
    expect(await screen.findByRole('alert')).toHaveTextContent('All seats are taken');
  });

  it('lets the owner make codes for free seats, and says when that failed', async () => {
    const [short, full] = [teamOf({ seats: { total: 5, taken: 2, unusedCodes: 1, codesToMake: 2 } }), teamOf()];
    const generate = '/agencies/a/coupons/generate';
    let answers: Array<() => object> = [() => { throw new Error('offline'); }, () => ({ coupons: [] })];
    let team = short;
    apiRequest.mockImplementation(async (path?: string) => {
      if (path !== generate) return { data: team };
      const [answer, ...rest] = answers;
      answers = rest;
      const made = answer();
      team = full;
      return made;
    });
    show();
    const button = await screen.findByRole('button', { name: 'Make new codes (2)' });
    fireEvent.click(button);
    expect(await screen.findByRole('alert')).toHaveTextContent('The codes were not made');
    fireEvent.click(button);
    expect(await screen.findByText('Codes nobody used yet: 3')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Make new codes/ })).toBeNull();
  });

  it('lets somebody try again when the team could not be loaded', async () => {
    apiRequest.mockRejectedValue(new Error('offline'));
    show();
    const button = await screen.findByRole('button', { name: 'Try Again' }, { timeout: 4000 });
    apiRequest.mockResolvedValue({ data: teamOf({ runs: false, listings: { limit: 0, used: 0, left: 0, runs: false, renewsAt: null } }) });
    fireEvent.click(button);
    expect(await screen.findByText(/Nobody can post for it until it is renewed/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Give code' })).toBeNull();
  });
});
