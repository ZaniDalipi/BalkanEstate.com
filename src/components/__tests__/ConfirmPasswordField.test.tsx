import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ConfirmPasswordField } from '../ConfirmPasswordField';

describe('ConfirmPasswordField', () => {
  it('asks for the password by name and passes on what is typed', () => {
    const onChange = vi.fn();
    render(<ConfirmPasswordField id="p" value="" onChange={onChange} />);
    const field = screen.getByLabelText(/password/i);
    expect(field).toHaveAttribute('type', 'password');
    fireEvent.change(field, { target: { value: 'typed' } });
    expect(onChange).toHaveBeenCalledWith('typed');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says next to the field why it was refused', () => {
    render(<ConfirmPasswordField id="p" value="x" onChange={() => undefined} error="Incorrect password" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Incorrect password');
    expect(screen.getByLabelText(/password/i)).toHaveAccessibleDescription('Incorrect password');
  });
});
