/** The profile header: agency agents get the agency bar and card; a photo that fails shows the drawn avatar; visitors are asked to sign in. */
import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Agent, Agency } from '@/src/shared/types/models';
import AgentProfileHeader from '@/src/features/agents/presentation/components/AgentProfileHeader';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const h = vi.hoisted(() => ({ dispatch: vi.fn() }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: null, isAuthenticated: false }, dispatch: h.dispatch }),
}));
vi.mock('@/src/features/notifications', () => ({ NotificationCenter: () => null }));
vi.mock('@/src/shared/components/avatar/DefaultAvatar', () => ({ default: () => <div data-testid="drawn-avatar" /> }));

const agent = { id: 'a1', userId: 'u1', name: 'Ana Hoxha', agencyName: 'Tirana Homes', city: 'Tirana', country: 'Albania', avatarUrl: 'https://x/a.jpg' } as Agent;
const stats = { rating: 4.8, reviews: 3, totalSales: 12, yearsExperience: 5 } as Parameters<typeof AgentProfileHeader>[0]['stats'];
const agency = { id: 'g1', name: 'Tirana Homes', totalAgents: 4, totalProperties: 20 } as Agency;
const noop = () => {};
const props = {
  agent, stats, activeListings: [], agencyData: agency, agencyGradient: 'bg-blue-600', headerGradient: 'bg-blue-600',
  savedAgent: false, isOwner: false, hasCoverImage: false as const,
  onBack: noop, onSaveAgent: noop, onShareAgent: noop, onAgencyClick: noop, onVisitAgency: vi.fn(), onOpenEditModal: noop,
};

describe('agent profile header', () => {
  it('an agency agent gets the agency card, whose button visits the agency', () => {
    render(<AgentProfileHeader {...props} isAgencyAgent="g1" />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ana Hoxha');
    expect(screen.getByText('profilePage.badges.topAgent')).toBeTruthy();
    fireEvent.click(screen.getByText('profilePage.agencyCard.visitAgency'));
    expect(props.onVisitAgency).toHaveBeenCalled();
  });

  it('an independent agent has no agency card', () => {
    render(<AgentProfileHeader {...props} isAgencyAgent={false} />);
    expect(screen.queryByText('profilePage.agencyCard.visitAgency')).toBeNull();
  });

  it('a photo that fails to load shows the drawn avatar', () => {
    render(<AgentProfileHeader {...props} isAgencyAgent={false} />);
    fireEvent.error(screen.getByAltText('Ana Hoxha'));
    expect(screen.getByTestId('drawn-avatar')).toBeTruthy();
  });

  it('a visitor pressing the account button is asked to sign in', () => {
    render(<AgentProfileHeader {...props} isAgencyAgent={false} />);
    fireEvent.click(screen.getByRole('button', { name: 'nav:loginRegister' }));
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
