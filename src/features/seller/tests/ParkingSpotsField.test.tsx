import React, { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@/src/tests/test-utils';
import { ParkingSpotsField } from '../presentation/components/listingFields/ParkingSpotsField';

const NONE = /parkingNone|No parking/;
const HAS = /parkingAvailable|Has parking/;

/** Holds the values the way the listing form does, so the flow can be followed. */
const Harness: React.FC<{ type: string; spots?: number; area?: number }> = ({ type, spots: s = 0, area: a = 0 }) => {
  const [value, setValue] = useState({ spots: s, area: a });
  return (
    <>
      <ParkingSpotsField propertyType={type} spots={value.spots} area={value.area} onChange={setValue} />
      <output data-testid="stored">{`${value.spots}|${value.area}`}</output>
    </>
  );
};

const stored = () => screen.getByTestId('stored').textContent;

describe('ParkingSpotsField', () => {
  it('lets an apartment seller say there is parking, how many spots and how big', () => {
    render(<Harness type="apartment" />);

    expect(screen.getByRole('radio', { name: NONE })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: HAS }));
    expect(stored()).toBe('1|0');

    const [count, area] = screen.getAllByRole('spinbutton');
    fireEvent.change(count, { target: { value: '2' } });
    fireEvent.blur(count);
    fireEvent.change(area, { target: { value: '25' } });
    fireEvent.blur(area);
    expect(stored()).toBe('2|25');

    fireEvent.click(screen.getByRole('radio', { name: NONE }));
    expect(stored()).toBe('0|0');
  });

  it('shows the saved count and area when editing a house that has parking', () => {
    render(<Harness type="house" spots={2} area={30} />);
    expect(screen.getByRole('radio', { name: HAS })).toHaveAttribute('aria-checked', 'true');
    const [count, area] = screen.getAllByRole('spinbutton');
    expect(count).toHaveValue(2);
    expect(area).toHaveValue(30);
  });

  it('asks a parking listing only for its number of spaces', () => {
    render(<Harness type="parking" spots={1} />);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getAllByRole('spinbutton')).toHaveLength(1);
  });

  it('asks nothing about parking for land', () => {
    const { container } = render(
      <ParkingSpotsField propertyType="land" spots={0} area={0} onChange={() => {}} />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
