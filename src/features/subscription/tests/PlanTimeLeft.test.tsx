import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import PlanTimeLeft from '../presentation/management/views/PlanTimeLeft';

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  ...(await import('@/src/features/listing-events/components/testI18n')).englishDefaults(),
}));

const NOW = new Date('2026-12-26T22:00:00Z');
const plan = {
  expiresAt: '2026-12-26T22:00:03Z', daysRemaining: 1, isExpired: false, autoRenewing: false,
  daysUsed: 360, totalDays: 360, progressPercent: 100, onReachedZero: vi.fn(),
};

describe('PlanTimeLeft', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); plan.onReachedZero.mockClear(); });
  afterEach(() => vi.useRealTimers());

  it('ticks down and asks for the plan again at zero', () => {
    render(<PlanTimeLeft {...plan} />);
    const timer = screen.getByRole('timer');
    expect(timer).toHaveAccessibleName('Time Remaining: 0 hr 0 min 3 sec');
    act(() => { vi.advanceTimersByTime(1000); });
    expect(timer).toHaveAccessibleName('Time Remaining: 0 hr 0 min 2 sec');
    expect(plan.onReachedZero).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(2000); });
    expect(plan.onReachedZero).toHaveBeenCalledTimes(1);
  });

  it('offers to renew only where the plan can be bought again', () => {
    const onRenew = vi.fn();
    const { rerender } = render(<PlanTimeLeft {...plan} onRenew={onRenew} />);
    fireEvent.click(screen.getByRole('button', { name: /Renew Now/ }));
    expect(onRenew).toHaveBeenCalledTimes(1);
    rerender(<PlanTimeLeft {...plan} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('stays with the days while the plan has long to go', () => {
    render(<PlanTimeLeft {...plan} daysRemaining={120} onRenew={vi.fn()} />);
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('120')).toBeInTheDocument();
  });
});
