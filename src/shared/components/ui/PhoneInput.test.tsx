/** The phone field checks its number on every form. */
import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import PhoneInput from './PhoneInput';

vi.unmock('react-i18next');
vi.mock('@/constants/phoneCountryCodes', async (original) => ({
  ...(await original<typeof import('@/constants/phoneCountryCodes')>()), getCachedDefaultPhoneCode: async () => '+383',
}));
const send = vi.fn();

const Form: React.FC<{ saved?: string; required?: boolean; noValidate?: boolean }> = ({ saved = '', required, noValidate }) => {
  const [value, setValue] = useState(saved);
  return (
    <form noValidate={noValidate} onSubmit={(event) => { event.preventDefault(); send(value); }}>
      <label htmlFor="p">Phone</label><PhoneInput id="p" value={value} onChange={setValue} required={required} defaultCountryCode="+383" />
      <button type="submit">Save</button>
    </form>
  );
};
const phone = () => screen.getByLabelText('Phone');
const save = () => fireEvent.click(screen.getByText('Save'));

describe('the phone field', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => { send.mockReset(); });

  it('does not let a form go with a number that is not finished, and says why', () => {
    render(<Form saved="+3834410" />);
    expect(screen.queryByRole('alert')).toBeNull();
    save();
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Numbers with +383 have at least 8.');
    expect(phone()).toHaveAccessibleDescription(/too few digits/);
    expect(phone()).toHaveFocus();
    fireEvent.change(phone(), { target: { value: '44 101 234' } });
    expect(screen.queryByRole('alert')).toBeNull();
    save();
    expect(send).toHaveBeenCalledWith('+38344101234');
  });

  it('says it when the field is left, and one digit too many at once', () => {
    render(<Form />);
    fireEvent.change(phone(), { target: { value: '44' } });
    expect(screen.queryByRole('alert')).toBeNull();
    fireEvent.blur(phone());
    expect(screen.getByRole('alert')).toBeInTheDocument();
    fireEvent.change(phone(), { target: { value: '441234567' } });
    expect(screen.getByRole('alert')).toHaveTextContent('at most 8');
  });

  it('can be empty unless the form needs it', () => {
    const { unmount } = render(<Form />);
    save();
    expect(send).toHaveBeenCalledWith('');
    unmount();
    send.mockReset();
    render(<Form required />);
    save();
    expect(send).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Phone number is required');
  });

  it('takes the country from a whole number that is pasted or filled in', () => {
    render(<Form />);
    fireEvent.change(phone(), { target: { value: '+389 70 123 456' } });
    expect(screen.getByRole('combobox')).toHaveValue('+389');
    fireEvent.change(phone(), { target: { value: '00355 67 123 4567' } });
    expect(screen.getByRole('combobox')).toHaveValue('+355');
    save();
    expect(send).toHaveBeenCalledWith('+355671234567');
  });

  it('also says it in a form that checks by itself', () => {
    render(<Form saved="+3834410" noValidate />);
    save();
    expect(screen.getByRole('alert')).toBeInTheDocument();
  });
});
