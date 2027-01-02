/** An agency can't exist without a phone number, so it is asked for and checked before anything is paid. */
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const OWNER = { id: 'u1', role: 'agent', agentId: 'AG-1', availableRoles: ['agent'], email: 'ana@try.test', phone: '+38344123456', city: 'Budva', country: 'Montenegro', agencyName: 'Hundred Homes' };
const state = { currentUser: OWNER, pendingAgencyData: null };
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state, dispatch: vi.fn() }) }));
vi.mock('@/components/shared/Footer', () => ({ default: () => null }));
vi.mock('@/src/shared/components/forms/FormLeaveGuard', () => ({ default: () => null }));

const { default: CreateAgencyPage } = await import('../components/CreateAgencyPage');

const next = () => fireEvent.click(screen.getByRole('button', { name: /^(common:)?next$/i }));
const phone = () => document.getElementById('phone') as HTMLInputElement;
const reason = () => document.getElementById('phone-error');

describe('the phone number of a new agency', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('scrollTo', vi.fn());
    render(<CreateAgencyPage />);
    next();
    next();
  });

  it.each([['too short', '44 10'], ['missing', '']])('stops at the contact step when it is %s', (_, typed) => {
    fireEvent.change(phone(), { target: { value: typed } });
    next();
    expect(reason()).toHaveAttribute('role', 'alert');
    expect(phone()).toHaveAttribute('aria-describedby', 'phone-error');
  });

  it('goes on once it is right', () => {
    fireEvent.change(phone(), { target: { value: '44 10' } });
    next();
    fireEvent.change(phone(), { target: { value: '44 123 456' } });
    expect(reason()).toBeNull();
    next();
    expect(phone()).toBeNull();
  });
});
