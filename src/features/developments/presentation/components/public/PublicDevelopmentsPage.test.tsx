import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';

vi.mock('react-i18next', async () => (await import('./explorer/__tests__/i18nMock')).default);
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: { isAuthenticated: false } }) }));
vi.mock('../shared/DevelopmentCard', () => ({ DevelopmentCard: ({ development }: { development: { name: string } }) => <p>{development.name}</p> }));
const list = vi.hoisted(() => vi.fn());
vi.mock('../../../data/developmentsApi', async (original) => ({ ...(await original<object>()), listPublicDevelopments: list }));

const { default: PublicDevelopmentsPage } = await import('./PublicDevelopmentsPage');

const TOTAL = 50;
const page = ({ limit, skip }: { limit: number; skip: number }) => ({
  items: Array.from({ length: Math.min(limit, TOTAL - skip) }, (_, i) => ({ id: `d${skip + i}`, slug: `d${skip + i}`, name: `Residence ${skip + i}` })),
  total: TOTAL,
});
beforeEach(() => {
  list.mockReset().mockImplementation(async (filters) => page(filters));
});

const open = () => render(<QueryClientProvider client={createTestQueryClient()}><PublicDevelopmentsPage /></QueryClientProvider>);

it('reaches every residence, a page at a time', async () => {
  open();
  await screen.findByText('Residence 23');
  expect(screen.queryByText('Residence 24')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Show more (26)' }));
  await screen.findByText('Residence 47');
  fireEvent.click(screen.getByRole('button', { name: 'Show more (2)' }));
  await screen.findByText('Residence 49');
  expect(screen.queryByRole('button', { name: /Show more/ })).not.toBeInTheDocument();
  expect(screen.getAllByText(/^Residence/)).toHaveLength(TOTAL);
});

it('keeps what is listed when the next page fails, and offers it again', async () => {
  open();
  await screen.findByText('Residence 23');
  list.mockRejectedValueOnce(new Error('offline'));
  fireEvent.click(screen.getByRole('button', { name: 'Show more (26)' }));
  await waitFor(() => expect(list).toHaveBeenCalledTimes(2));
  fireEvent.click(await screen.findByRole('button', { name: 'Show more (26)' }));
  await screen.findByText('Residence 47');
  expect(screen.getByText('Residence 0')).toBeInTheDocument();
});
