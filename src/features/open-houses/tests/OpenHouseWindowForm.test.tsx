import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import OpenHouseWindowForm from '../presentation/components/OpenHouseWindowForm';

vi.mock('react-i18next', async () => (await import('@/src/features/listing-events/tests/testI18n')).englishDefaults());

const dmy = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

describe('OpenHouseWindowForm — dates and times', () => {
  it("can't be given an impossible date, and says so as soon as a date is out of range", () => {
    render(<OpenHouseWindowForm existing={[]} onAdd={vi.fn()} />);
    const date = screen.getByLabelText('Date');

    // The reported case: "82/20/272" — the keys give a real date instead.
    fireEvent.change(date, { target: { value: '82/20/272' } });
    expect(date).toHaveValue('08/02/2027');

    fireEvent.change(date, { target: { value: '13/13' } });
    expect(date).toHaveValue('13/1');

    fireEvent.change(date, { target: { value: dmy(inDays(-2)) } });
    expect(screen.getByRole('alert')).toHaveTextContent('or later');

    fireEvent.change(date, { target: { value: dmy(inDays(400)) } });
    expect(screen.getByRole('alert')).toHaveTextContent('or earlier');
  });

  it('takes 24-hour times only and finishes a half-typed one', () => {
    render(<OpenHouseWindowForm existing={[]} onAdd={vi.fn()} />);
    const from = screen.getByLabelText('From');
    fireEvent.change(from, { target: { value: '2499' } });
    expect(from).toHaveValue('2');
    fireEvent.change(from, { target: { value: '-1' } });
    expect(from).toHaveValue('1');
    fireEvent.blur(from);
    expect(from).toHaveValue('01:00');
  });

  it('adds a valid window and refuses a negative visitor cap', () => {
    const onAdd = vi.fn();
    render(<OpenHouseWindowForm existing={[]} onAdd={onAdd} />);
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: dmy(inDays(7)) } });
    fireEvent.change(screen.getByLabelText('Max. visitors (optional)'), { target: { value: '-20' } });
    expect(screen.getByLabelText('Max. visitors (optional)')).toHaveValue('20');
    fireEvent.click(screen.getByText('Add this date'));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ capacity: 20 }));
  });
});
