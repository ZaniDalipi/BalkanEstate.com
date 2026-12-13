import { beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import type { Development } from '../../../../domain/types';
import { PaymentPlanEditor } from './PaymentPlanEditor';
import { NearbyEditor } from './NearbyEditor';

vi.mock('react-i18next', async () => (await import('../../public/explorer/__tests__/i18nMock')).default);
const h = vi.hoisted(() => ({ update: vi.fn(), tile: vi.fn() }));
vi.mock('../../../hooks/useDevelopmentMutations', () => ({
  useUpdateDevelopment: () => ({ update: (...a: unknown[]) => h.update(...a), isLoading: false }),
}));
vi.mock('@/src/features/map/data/poi/poiApi', () => ({ fetchPoiTile: (...a: unknown[]) => h.tile(...a) }));

const dev = { id: 'd1', name: 'Vardar', slug: 'vardar', lat: 41.9981, lng: 21.4254 } as Development;
const mount = (ui: React.ReactElement) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

beforeEach(() => {
  h.update = vi.fn();
  h.tile = vi.fn();
});

describe('PaymentPlanEditor', () => {
  const addStep = (label: string, percent: string) => {
    fireEvent.click(screen.getByRole('button', { name: 'Add an instalment' }));
    const labels = screen.getAllByLabelText('When');
    const percents = screen.getAllByLabelText('Share (%)');
    fireEvent.change(labels[labels.length - 1], { target: { value: label } });
    fireEvent.change(percents[percents.length - 1], { target: { value: percent } });
  };

  it('shows the running total and refuses a plan that is not 100%, without saving', () => {
    mount(<PaymentPlanEditor development={dev} canEdit />);
    addStep('On signing', '30');
    addStep('Handover', '60');
    expect(screen.getByText('Total: 90% of 100%')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent('profile.errors.total');
    expect(h.update).not.toHaveBeenCalled();
  });

  it('saves only the payment plan, and puts a server refusal next to its field', async () => {
    h.update.mockRejectedValue(Object.assign(new Error('bad'), { statusCode: 400, details: { code: 'FIELD_TOO_LONG', details: { field: 'paymentPlan.steps.0.label', params: { max: 80 } } } }));
    mount(<PaymentPlanEditor development={dev} canEdit />);
    addStep('On signing', '100');
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.getByLabelText('When')).toHaveAttribute('aria-invalid', 'true'));
    expect(h.update).toHaveBeenCalledWith({ paymentPlan: { steps: [{ label: 'On signing', percent: 100 }] } });
    expect(screen.getByLabelText('When')).toHaveAccessibleDescription('Too long: 80 characters at most.');
  });
});

describe('NearbyEditor', () => {
  it('suggests the nearest places from the map and adds one as an editable row', async () => {
    // One tile has a school ~150 m away; the others are empty.
    h.tile.mockResolvedValue([]);
    h.tile.mockResolvedValueOnce([{ id: 's', name: 'Goce Delčev', category: 'education', lat: 41.9995, lng: 21.4254, rank: 1 }]);
    mount(<NearbyEditor development={dev} canEdit />);
    fireEvent.click(screen.getByRole('button', { name: 'Suggest places from the map' }));
    const add = await screen.findByRole('button', { name: /^Add profile\.nearby\.kinds\.school · Goce Delčev/ });
    fireEvent.click(add);
    expect(screen.getByLabelText('Name (optional)')).toHaveValue('Goce Delčev');
    expect(within(screen.getByLabelText('Place') as HTMLElement).getByRole('option', { selected: true })).toHaveValue('school');
  });

  it('says so when the map places cannot be loaded, and offers to retry', async () => {
    h.tile.mockRejectedValue(new Error('offline'));
    mount(<NearbyEditor development={dev} canEdit />);
    fireEvent.click(screen.getByRole('button', { name: 'Suggest places from the map' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be loaded');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});
