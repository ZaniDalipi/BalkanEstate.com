import React, { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@/src/tests/test-utils';
import { ParkingSpotsField } from '../presentation/components/ParkingSpotsField';

const NONE = /parkingNone|No parking/;
const HAS = /parkingAvailable|Has parking/;

/** Holds the count the way the listing form does, so the flow can be followed. */
const Harness: React.FC<{ type: string; initial?: number }> = ({ type, initial = 0 }) => {
  const [spots, setSpots] = useState(initial);
  return (
    <>
      <ParkingSpotsField propertyType={type} spots={spots} onChange={setSpots} />
      <output data-testid="stored">{spots}</output>
    </>
  );
};

describe('ParkingSpotsField', () => {
  it('lets an apartment seller say there is parking and how many spots', () => {
    render(<Harness type="apartment" />);

    expect(screen.getByRole('radio', { name: NONE })).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('radio', { name: HAS }));
    expect(screen.getByTestId('stored')).toHaveTextContent('1');

    fireEvent.click(screen.getByRole('button', { name: /increase/i }));
    expect(screen.getByTestId('stored')).toHaveTextContent('2');

    fireEvent.click(screen.getByRole('radio', { name: NONE }));
    expect(screen.getByTestId('stored')).toHaveTextContent('0');
  });

  it('shows the saved count when editing a house that has parking', () => {
    render(<Harness type="house" initial={2} />);
    expect(screen.getByRole('radio', { name: HAS })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('spinbutton')).toHaveValue(2);
  });

  it('asks a parking listing only for its number of spaces', () => {
    render(<Harness type="parking" initial={1} />);
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton')).toHaveValue(1);
  });

  it('asks nothing about parking for land', () => {
    const { container } = render(<ParkingSpotsField propertyType="land" spots={0} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
