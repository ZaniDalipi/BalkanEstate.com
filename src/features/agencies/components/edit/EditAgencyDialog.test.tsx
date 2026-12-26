import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Agency } from '@/types';
import { managesAgency } from '../../utils/managesAgency';
import EditAgencyDialog from './EditAgencyDialog';

const { updateAgency } = vi.hoisted(() => ({ updateAgency: vi.fn() }));
vi.mock('../../api', async (original) => ({ ...(await original<object>()), updateAgency }));
vi.mock('@/src/features/seller/components/MapLocationPicker', () => ({ default: () => <div>map</div> }));
vi.mock('@/src/features/achievements', () => ({ AchievementsSection: ({ owner }: { owner: { id: string } }) => <p>achievements of {owner.id}</p> }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ i18n: { language: 'en' }, t: (key: string, fallback?: string | { defaultValue?: string }) => (typeof fallback === 'object' ? fallback.defaultValue : fallback) ?? key }),
}));

const agency = { _id: 'a1', name: 'Kranje', email: 'office@kranje.test', phone: '+38344123456', website: '', languages: ['English'], description: '' } as unknown as Agency;
const show = (change: Partial<Agency> = {}) => {
  const [onSaved, onClose] = [vi.fn(), vi.fn()];
  render(<QueryClientProvider client={new QueryClient()}><EditAgencyDialog agency={{ ...agency, ...change }} onSaved={onSaved} onClose={onClose} /></QueryClientProvider>);
  return { onSaved, onClose };
};
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

describe('editing an agency', () => {
  beforeEach(() => updateAgency.mockReset());

  it('saves what was changed, and closes only after that', async () => {
    const { onSaved } = show();
    expect(screen.getByText('achievements of a1')).toBeInTheDocument();
    type('Website', 'kranje.example.com');
    type('Languages Spoken (comma-separated)', 'English, Albanian, ');
    let answer: (value: unknown) => void = () => undefined;
    updateAgency.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    save();
    expect(await screen.findByRole('button', { name: /Saving/ })).toBeDisabled();
    expect(onSaved).not.toHaveBeenCalled();
    answer({ agency: { name: 'Kranje' } });
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(updateAgency).toHaveBeenCalledWith('a1', expect.objectContaining({ website: 'https://kranje.example.com/', languages: ['English', 'Albanian'] }));
  });

  it('shows all that is wrong next to the fields, and sends nothing', async () => {
    show();
    type('Agency Name *', 'K');
    type('Email *', 'office@kranje');
    type('Facebook URL', 'javascript:alert(1)');
    save();
    expect(await screen.findByText('Something is missing or not right yet. See the marked fields.')).toBeInTheDocument();
    expect(screen.getAllByRole('alert')).toHaveLength(4);
    expect(screen.getByLabelText('Agency Name *')).toHaveFocus();
    expect(updateAgency).not.toHaveBeenCalled();
  });

  it('keeps what was typed when saving fails', async () => {
    const { onSaved } = show();
    type('City', 'Tirana');
    updateAgency.mockRejectedValueOnce(Object.assign(new Error('x'), { statusCode: 500 }));
    save();
    expect(await screen.findByRole('alert')).toHaveTextContent('The changes were not saved.');
    expect(screen.getByLabelText('City')).toHaveValue('Tirana');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('lets an agency with an old phone number change everything else', async () => {
    const { onSaved } = show({ phone: '044123456' });
    updateAgency.mockResolvedValueOnce({ agency: {} });
    save();
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
  });
});

it('the owner and the admins may change an agency, however the server names them', () => {
  const agency = { ownerId: { _id: 'o' }, admins: [{ _id: 'x' }, 'y'] };
  expect(['o', 'x', 'y', 'z'].map((id) => managesAgency(agency, { id }))).toEqual([true, true, true, false]);
  expect(managesAgency({}, { id: '' })).toBe(false);
});
