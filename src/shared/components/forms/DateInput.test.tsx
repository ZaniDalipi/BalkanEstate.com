import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DateInput } from './DateInput';
import { DateTimeInput } from './DateTimeInput';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (_: string, options?: { defaultValue?: string; date?: string }) => (options?.defaultValue ?? '').replace('{{date}}', options?.date ?? '') }),
}));

const send = vi.fn();
const sent = vi.fn();
const Form = ({ start = '', min }: { start?: string; min?: string }) => {
  const [day, setDay] = useState(start);
  return (
    <form onSubmit={(e) => { e.preventDefault(); sent(day); }}>
      <DateInput aria-label="Until" value={day} min={min} onChange={(next) => { send(next); setDay(next); }} />
      <button type="button" onClick={() => setDay('')}>Clear</button>
      <button type="submit">Save</button>
    </form>
  );
};
const field = () => screen.getByLabelText<HTMLInputElement>('Until');
const type = (value: string) => fireEvent.change(field(), { target: { value } });

describe('a date field', () => {
  it('shows and reads day, month, year', () => {
    send.mockClear();
    render(<Form start="2027-01-16" />);
    expect(field()).toHaveValue('16/01/2027');
    type('05022027');
    expect(field()).toHaveValue('05/02/2027');
    expect(send).toHaveBeenLastCalledWith('2027-02-05');
  });

  it('keeps a half-typed date, says what is missing and does not let the form go', () => {
    sent.mockClear();
    render(<Form start="2027-01-16" />);
    type('16/01/20');
    expect(field()).toHaveValue('16/01/20');
    expect(send).toHaveBeenLastCalledWith('');
    fireEvent.click(screen.getByText('Save'));
    expect(sent).not.toHaveBeenCalled();
    fireEvent.blur(field());
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the date as dd/mm/yyyy');
  });

  it('refuses a day before the first one, and can be left empty', () => {
    sent.mockClear();
    render(<Form min="2027-01-02" />);
    type('01/01/2027');
    expect(screen.getByRole('alert')).toHaveTextContent('Choose 02/01/2027 or later');
    fireEvent.click(screen.getByText('Save'));
    expect(sent).not.toHaveBeenCalled();
    type('');
    fireEvent.click(screen.getByText('Save'));
    expect(sent).toHaveBeenCalledWith('');
  });

  it('can be picked from the calendar, and follows a change from outside', () => {
    render(<Form start="2027-01-16" />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose a date' }));
    expect(screen.getByText('January 2027')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Wed, 20/01/2027' }));
    expect(field()).toHaveValue('20/01/2027');
    expect(screen.queryByText('January 2027')).not.toBeInTheDocument();
    fireEvent.click(screen.getByText('Clear'));
    expect(field()).toHaveValue('');
  });

  it('closes only the calendar on Esc, not the dialog around it', () => {
    const closeDialog = vi.fn();
    window.addEventListener('keydown', closeDialog);
    render(<Form start="2027-01-16" />);
    fireEvent.click(screen.getByRole('button', { name: 'Choose a date' }));
    fireEvent.keyDown(screen.getByRole('button', { name: 'Sat, 16/01/2027' }), { key: 'Escape' });
    window.removeEventListener('keydown', closeDialog);
    expect(screen.queryByText('January 2027')).not.toBeInTheDocument();
    expect(closeDialog).not.toHaveBeenCalled();
  });
});

describe('a date with a time', () => {
  const Moment = () => {
    const [moment, setMoment] = useState('');
    return <><DateTimeInput value={moment} onChange={setMoment} /><output>{moment}</output></>;
  };
  it('adds the end of the day to a new date, and a 24-hour time can be typed', () => {
    render(<Moment />);
    const [day, time] = screen.getAllByRole('textbox');
    fireEvent.change(day, { target: { value: '16012027' } });
    expect(screen.getByRole('status')).toHaveTextContent('2027-01-16T23:59');
    fireEvent.change(time, { target: { value: '1430' } });
    expect(screen.getByRole('status')).toHaveTextContent('2027-01-16T14:30');
  });
});
