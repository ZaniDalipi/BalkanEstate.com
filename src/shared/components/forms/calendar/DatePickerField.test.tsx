import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import DatePickerField from './DatePickerField';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (_: string, options?: { defaultValue?: string }) => options?.defaultValue ?? '' }),
}));

const Form = ({ start = '' }) => {
  const [day, setDay] = useState(start);
  return <DatePickerField label="Date" value={day} onChange={setDay} min="2026-12-28" max="2027-01-20" />;
};
const field = () => screen.getByRole('button', { name: /^Date/ });
const day = (name: string) => screen.getByRole('button', { name });
const press = (key: string) => fireEvent.keyDown(document.activeElement!, { key });

describe('DatePickerField', () => {
  it('opens on the first day that can be chosen and shows what was picked', () => {
    render(<Form />);
    fireEvent.click(field());
    expect(screen.getByText('December 2026')).toBeInTheDocument();
    expect(day('Mon, 28/12/2026')).toHaveFocus();
    expect(day('Sun, 27/12/2026')).toBeDisabled();
    fireEvent.click(day('Tue, 29/12/2026'));
    expect(field()).toHaveTextContent('Tue, 29/12/2026');
    expect(screen.queryByText('December 2026')).not.toBeInTheDocument();
  });

  it('goes by month as far as there are days to choose, and no further', () => {
    render(<Form />);
    fireEvent.click(field());
    fireEvent.click(day('Previous month'));
    expect(screen.getByText('December 2026')).toBeInTheDocument();
    fireEvent.click(day('Next month'));
    fireEvent.click(day('Next month'));
    expect(screen.getByText('January 2027')).toBeInTheDocument();
    expect(day('Thu, 21/01/2027')).toBeDisabled();
  });

  it('moves with the arrow keys, also into the next month', () => {
    render(<Form start="2026-12-31" />);
    fireEvent.click(field());
    press('ArrowRight');
    expect(day('Fri, 01/01/2027')).toHaveFocus();
    press('ArrowDown');
    expect(day('Fri, 08/01/2027')).toHaveFocus();
    press('Escape');
    expect(field()).toHaveFocus();
    expect(field()).toHaveTextContent('Thu, 31/12/2026');
  });
});
