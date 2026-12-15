/**
 * A big site (hundreds of listings) can be fetched a batch at a time: pick
 * "100 listings" and tick "skip listings I already have", and each fetch
 * brings the next 100 not imported yet.
 */

import React, { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) =>
      `${key.split(':').pop()}${opts && 'count' in opts ? ` ${opts.count}` : ''}`,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}));

import { fetchPlanQuery, type FetchPlan } from '@/src/features/listing-sources/data/listingSourceApi';
import { batchChoice, withBatchChoice } from '@/src/features/listing-sources/domain/fetchBatch';
import FetchBatchPicker from '@/src/features/listing-sources/presentation/components/FetchBatchPicker';

describe('fetch plan', () => {
  it('asks the server for the whole feed, a batch, or the next batch of new listings', () => {
    expect(fetchPlanQuery()).toBe('');
    expect(fetchPlanQuery({})).toBe('');
    expect(fetchPlanQuery({ limit: 100 })).toBe('?limit=100');
    expect(fetchPlanQuery({ limit: 100, newOnly: true })).toBe('?limit=100&newOnly=true');
    expect(fetchPlanQuery({ newOnly: true })).toBe('?newOnly=true');
  });

  it('picking a batch skips listings already imported, unless the user said otherwise', () => {
    expect(withBatchChoice({}, '100')).toEqual({ limit: 100, newOnly: true });
    expect(withBatchChoice({ limit: 100, newOnly: false }, '250')).toEqual({ limit: 250, newOnly: false });
    expect(withBatchChoice({ limit: 100, newOnly: true }, 'all')).toEqual({ newOnly: true });
    expect(withBatchChoice({ limit: 100 }, 'nonsense')).toEqual({ newOnly: undefined });
    expect(batchChoice({})).toBe('all');
    expect(batchChoice({ limit: 50 })).toBe('50');
  });
});

describe('FetchBatchPicker', () => {
  const Harness: React.FC<{ onPlan: (p: FetchPlan) => void }> = ({ onPlan }) => {
    const [plan, setPlan] = useState<FetchPlan>({});
    return <FetchBatchPicker plan={plan} onChange={(p) => { setPlan(p); onPlan(p); }} />;
  };

  it('lets the owner choose a batch size and whether to skip what they have', () => {
    const onPlan = vi.fn();
    render(<Harness onPlan={onPlan} />);
    const select = screen.getByRole('combobox', { name: /label/ });
    expect(select).toHaveValue('all');

    fireEvent.change(select, { target: { value: '100' } });
    expect(onPlan).toHaveBeenLastCalledWith({ limit: 100, newOnly: true });
    const skip = screen.getByRole('checkbox', { name: /newOnly/ });
    expect(skip).toBeChecked();

    fireEvent.click(skip);
    expect(onPlan).toHaveBeenLastCalledWith({ limit: 100, newOnly: false });
  });
});
