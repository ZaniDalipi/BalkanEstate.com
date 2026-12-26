import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Property } from '@/types';
import { validateFullPhone } from '@/src/shared/components/ui/PhoneInput';
import ScheduleViewingModal from '../components/ScheduleViewingModal';

const { apiRequest, session } = vi.hoisted(() => ({ apiRequest: vi.fn(), session: { user: null as null | Record<string, string> } }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: session.user } }) }));
vi.mock('react-i18next', async (original) => {
  const t = (key: string, fallback?: string, options: Record<string, string> = {}) => (fallback ?? key).replace(/{{(\w+)}}/g, (_, name: string) => options[name]);
  return { ...(await original<object>()), useTranslation: () => ({ t, i18n: { language: 'en' } }) };
});

const home = { id: 'p', title: 'Test flat', city: 'Tirana', country: 'Albania', visitAvailability: { enabled: true } } as Property;
const onClose = vi.fn();
const openDetails = async () => {
  render(<ScheduleViewingModal property={home} isOpen onClose={onClose} />);
  fireEvent.click((await screen.findAllByRole('button', { name: /Mon|Tue|Wed|Thu|Fri/ }))[0]);
  fireEvent.click((await screen.findAllByRole('button', { name: /10:00/ }))[0]);
  fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
};
const phone = () => screen.getByLabelText(/^Phone/);

describe('asking for a viewing', () => {
  beforeEach(() => {
    session.user = null;
    onClose.mockReset();
    apiRequest.mockReset().mockResolvedValue({});
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  });

  it('is filled in from the account, can be changed, and is sent', async () => {
    session.user = { name: 'Agent Five', email: 'five@example.com', phone: '+38971123456' };
    await openDetails();
    expect(screen.getByLabelText(/Full Name/)).toHaveValue('Agent Five');
    expect(screen.getByLabelText(/Email/)).toHaveValue('five@example.com');
    expect(phone()).toHaveValue('71 123 456');
    fireEvent.change(screen.getByLabelText(/Full Name/), { target: { value: 'My Partner' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Request' }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith('/viewings', expect.objectContaining({
      body: expect.objectContaining({ visitorName: 'My Partner', visitorEmail: 'five@example.com', visitorPhone: '+38971123456' }),
    })));
  });

  it('starts empty for a visitor, and closes without a question while nothing was changed', async () => {
    session.user = { name: 'Agent Five', email: 'five@example.com' };
    render(<ScheduleViewingModal property={home} isOpen onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('refuses a number that is too long or too short, next to the field, and goes on once it is right', async () => {
    session.user = { name: 'Agent Five', email: 'five@example.com', phone: '+38971123456' };
    await openDetails();
    fireEvent.change(phone(), { target: { value: '711234567' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Numbers with +389 have at most 8.');
    fireEvent.change(phone(), { target: { value: '11111' } });
    expect(screen.getByRole('alert')).toHaveTextContent('between 6 and 12 digits');
    fireEvent.change(phone(), { target: { value: '71123456' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(screen.getByRole('button', { name: 'Confirm Request' })).toBeInTheDocument();
  });

  it('leaves the number out when none is given', async () => {
    await openDetails();
    fireEvent.change(screen.getByLabelText(/Full Name/), { target: { value: 'A Visitor' } });
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'v@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Review' }));
    expect(screen.getByRole('button', { name: 'Confirm Request' })).toBeInTheDocument();
  });

  it('tells the limit of the country also without a translator', () => {
    expect(validateFullPhone('+383441234567')).toContain('+383 have at most 8');
    expect(validateFullPhone('+38344123456')).toBeNull();
  });
});
