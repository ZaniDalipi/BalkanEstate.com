import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it, vi } from 'vitest';
import type { Agency } from '@/types';
import ProfileForm from './ProfileForm';

const { updateAgency } = vi.hoisted(() => ({ updateAgency: vi.fn() }));
vi.mock('@/src/features/agencies/api', async (original) => ({ ...(await original<object>()), updateAgency }));
vi.mock('@/src/features/seller/components/MapLocationPicker', () => ({ default: () => <div>map</div> }));
vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ i18n: { language: 'en' }, t: (key: string, fallback?: string | { defaultValue?: string }) => (typeof fallback === 'object' ? fallback.defaultValue : fallback) ?? key }),
}));

const agency = { _id: 'a1', name: 'Kranje', email: 'office@kranje.test', phone: '+38344123456' } as unknown as Agency;
const show = (canEdit: boolean) => render(<QueryClientProvider client={new QueryClient()}><ProfileForm agency={agency} canEdit={canEdit} /></QueryClientProvider>);
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

it('says what is wrong, then that it was saved', async () => {
  show(true);
  fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'office@' } });
  save();
  expect(await screen.findByText('Please enter a valid email address')).toBeInTheDocument();
  expect(updateAgency).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'new@kranje.test' } });
  updateAgency.mockResolvedValueOnce({ agency: {} });
  save();
  expect(await screen.findByText('Agency updated successfully!')).toBeInTheDocument();
  expect(updateAgency).toHaveBeenCalledWith('a1', expect.objectContaining({ email: 'new@kranje.test' }));
});

it('other members can read it, but not change it', () => {
  show(false);
  expect(screen.getByLabelText('Agency Name *')).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Save Changes' })).not.toBeInTheDocument();
});
