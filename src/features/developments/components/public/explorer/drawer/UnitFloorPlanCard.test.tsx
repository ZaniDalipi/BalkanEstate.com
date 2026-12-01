import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { PublicUnit } from '../../../../types';
import { UnitFloorPlanCard } from './UnitFloorPlanCard';

vi.mock('react-i18next', async () => (await import('../__tests__/i18nMock')).default);

const unit = (floorplan?: { url: string }) => ({ id: 'u1', unitNumber: 'A-001', floorplan }) as PublicUnit;

describe('UnitFloorPlanCard', () => {
  it('shows the plan as its own section and opens it full screen', () => {
    const onOpen = vi.fn();
    render(<UnitFloorPlanCard unit={unit({ url: 'https://media.test/plan.png' })} onOpen={onOpen} />);
    expect(screen.getByRole('region', { name: 'Floor plan' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Floor plan · Apt A-001' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'View floor plan' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('is left out when the apartment has no plan', () => {
    const { container } = render(<UnitFloorPlanCard unit={unit()} onOpen={vi.fn()} />);
    expect(container).toBeEmptyDOMElement();
  });
});
