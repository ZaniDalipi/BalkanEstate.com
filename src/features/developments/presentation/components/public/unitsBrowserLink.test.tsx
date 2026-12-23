/** The building picker and the explorer's filters write the same query string by different routes. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NuqsAdapter } from 'nuqs/adapters/react-router/v7';
import { BrowserRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { useExplorerUrlState } from '../../hooks/useExplorerUrlState';
import type { PublicUnit } from '../../../domain/types';
import { UnitsBrowser } from './UnitsBrowser';

vi.mock('react-i18next', async () => (await import('./explorer/__tests__/i18nMock')).default);

const unit = (id: string, buildingName: string): PublicUnit =>
  ({ id, unitNumber: id, unitType: 'apartment', availability: 'available', listingIds: [], buildingName }) as PublicUnit;
const UNITS = [unit('A1', 'Block A'), unit('B1', 'Block B')];

function Page() {
  const { criteria, setCriteria } = useExplorerUrlState(0);
  return (
    <>
      <button onClick={() => setCriteria({ ...criteria, beds: [3] })}>three beds</button>
      <UnitsBrowser units={UNITS} slug="r" />
    </>
  );
}

beforeEach(() => window.history.replaceState(null, '', '/en/developments/r?unit=u1'));

it('keeps both in the link, in either order', async () => {
  render(<BrowserRouter><NuqsAdapter><Page /></NuqsAdapter></BrowserRouter>);
  const link = () => Object.fromEntries(new URLSearchParams(window.location.search));
  act(() => screen.getByText('three beds').click());
  await waitFor(() => expect(link()).toEqual({ unit: 'u1', beds: '3' }));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Block B' } });
  await waitFor(() => expect(link()).toEqual({ unit: 'u1', beds: '3', block: 'Block B' }));
  await waitFor(() => expect(screen.queryByText('A1')).not.toBeInTheDocument());
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'all' } });
  await waitFor(() => expect(link()).toEqual({ unit: 'u1', beds: '3' }));
});
