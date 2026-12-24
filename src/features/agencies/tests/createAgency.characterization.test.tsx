/**
 * Characterization tests for the create-agency page, written before its split
 * (P3-B5b) and kept unchanged after it: the prefill, the checks on each step,
 * and what is handed to payment (or to the confirmation, with Enterprise).
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CreateAgencyPage from '@/src/features/agencies/CreateAgencyPage.page';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

type TestUser = Record<string, unknown>;
const h = vi.hoisted(() => ({ user: null as null | Record<string, unknown>, dispatch: vi.fn(), navigate: vi.fn() }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user, pendingAgencyData: null }, dispatch: h.dispatch }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate, goBack: vi.fn() }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));

const AGENT: TestUser = {
  id: 'u1', role: 'agent', email: 'agent@example.com', phone: '+355691234567',
  city: 'Tirana', country: 'Albania', agencyName: 'Drita Homes', licenseNumber: 'LIC-1',
};

beforeEach(() => {
  localStorage.clear();
  h.dispatch.mockReset();
  h.navigate.mockReset();
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

const renderAs = (user: TestUser) => {
  h.user = user;
  render(<MemoryRouter><CreateAgencyPage /></MemoryRouter>);
};
const next = () => fireEvent.click(screen.getByText('common:next'));
const field = (id: string) => document.getElementById(id) as HTMLInputElement;
const pending = () => h.dispatch.mock.calls.map(c => c[0]).find(a => a.type === 'SET_PENDING_AGENCY_DATA')?.payload;

describe('create agency page', () => {
  it('fills in what the user\'s profile knows', () => {
    renderAs(AGENT);
    expect(field('name').value).toBe('Drita Homes');
  });

  it('each step checks its required fields before moving on', () => {
    renderAs({ ...AGENT, agencyName: '', city: '', email: '' });
    next();
    expect(screen.getByText('create.errors.nameRequired')).toBeTruthy();
    fireEvent.change(field('name'), { target: { name: 'name', value: 'Besa' } });
    next();
    expect(field('country')).toBeTruthy();
    next();
    expect(screen.getByText('create.errors.locationRequired')).toBeTruthy();
    fireEvent.change(field('city'), { target: { name: 'city', value: 'Tirana' } });
    next();
    expect(field('email')).toBeTruthy();
    next();
    expect(screen.getByText('create.errors.emailRequired')).toBeTruthy();
  });

  it('changing the country clears the city', () => {
    renderAs(AGENT);
    next();
    expect(field('city').value).toBe('Tirana');
    fireEvent.change(field('country'), { target: { name: 'country', value: 'Kosovo' } });
    expect(field('city').value).toBe('');
  });

  it('hands the agency to payment, with the years as a number and the areas as a list', () => {
    renderAs(AGENT);
    next(); next(); next();
    fireEvent.change(field('yearsInBusiness'), { target: { name: 'yearsInBusiness', value: '7' } });
    fireEvent.change(field('serviceAreas'), { target: { name: 'serviceAreas', value: 'Tirana, Durres, ' } });
    fireEvent.click(screen.getByText('create.continueToPayment'));

    expect(pending()).toMatchObject({
      name: 'Drita Homes', type: 'standard', city: 'Tirana', country: 'Albania', email: 'agent@example.com',
      licenseNumber: 'LIC-1', yearsInBusiness: 7, serviceAreas: ['Tirana', 'Durres'], languages: [], specializations: [],
      _hasLogoFile: false,
    });
    expect(pending().businessHours.sunday).toBe('Closed');
    expect(h.navigate).toHaveBeenCalledWith('/create-agency/payment');
  });

  it('with Enterprise active it goes to the confirmation instead', () => {
    renderAs({ ...AGENT, isEnterpriseTier: true, subscriptionStatus: 'active' });
    expect(screen.getByText('create.enterpriseActive')).toBeTruthy();
    next(); next(); next();
    fireEvent.click(screen.getByText('create.createAgency'));
    expect(h.navigate).toHaveBeenCalledWith('/create-agency/confirm');
  });

  it('a non-agent is told to become one and cannot go on', () => {
    renderAs({ id: 'b1', role: 'buyer' });
    expect(screen.getByText('create.warnings.agentRequired')).toBeTruthy();
    expect((screen.getByText('common:next').closest('button') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByText('create.becomeAgent'));
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/\/account\/profile$/));
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
