import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Property } from '@/types';
import VillaBookingModal from './VillaBookingModal';

vi.mock('@/context/AppContext', () => ({ useAppContext: () => ({ state: { currentUser: null, isAuthenticated: false }, dispatch: vi.fn() }) }));

const villa = { id: 'v1', title: 'Villa', city: 'Budva', country: 'Montenegro', price: 300, listingType: 'rent', rentPeriod: 'daily', imageUrl: '' } as unknown as Property;

const calendar = () => screen.queryByRole('dialog', { name: 'calendar.chooseDate' });

describe('the villa booking form', () => {
  it('closes only the calendar on Esc, and asks before leaving on the next one', () => {
    const onClose = vi.fn();
    render(<VillaBookingModal property={villa} isOpen onClose={onClose} />);
    fireEvent.change(screen.getByLabelText(/checkIn/), { target: { value: '28022099' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'calendar.chooseDate' })[0]);
    expect(calendar()).toBeTruthy();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(calendar()).toBeNull();
    expect(screen.queryByText('formDraft.leaveTitle')).toBeNull();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    expect(screen.getByText('formDraft.leaveTitle')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });
});
