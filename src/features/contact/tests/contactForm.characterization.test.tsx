/**
 * Characterization of the contact form before its split: the fields with
 * their floating labels, the error texts and the submit failure; the
 * advertising block (page and placement, creative upload, preview and
 * remove, uploading state) only for the advertising subject; the message
 * counter; the sending state. Snapshots plus the handlers each control
 * calls.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import ContactForm from '@/src/features/contact/presentation/components/ContactForm';
import type { ContactFormData } from '@/src/features/contact/domain/contact';

vi.mock('@/src/shared/components/ui/PhoneInput', () => ({
  default: (p: { id: string; value: string; error?: string; disabled?: boolean; onChange: (v: string) => void }) => (
    <input data-testid="phone" id={p.id} value={p.value} data-error={p.error ?? ''} disabled={p.disabled} onChange={e => p.onChange(e.target.value)} />
  ),
}));

const form = (over: Partial<ContactFormData> = {}): ContactFormData => ({
  name: '', email: '', phone: '', subject: 'general', message: '', ...over,
});
const setup = (over: Partial<React.ComponentProps<typeof ContactForm>> = {}) => {
  const props = {
    formData: form(), errors: {}, isSubmitting: false, submitError: null,
    onChange: vi.fn(), onPhoneChange: vi.fn(), onSubmit: vi.fn((e: React.FormEvent) => e.preventDefault()),
    onAdImageSelect: vi.fn(), onAdImageClear: vi.fn(), ...over,
  };
  return { props, ...render(<ContactForm {...props} />) };
};

describe('ContactForm (characterization)', () => {
  it('an empty general enquiry', () => {
    const { container, props } = setup();
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.queryByText('contact:advertising.heading')).toBeNull();
    fireEvent.change(container.querySelector('#contact-name')!, { target: { value: 'Ana' } });
    fireEvent.change(container.querySelector('#contact-email')!, { target: { value: 'a@x.com' } });
    fireEvent.change(container.querySelector('#contact-subject')!, { target: { value: 'buying' } });
    fireEvent.change(container.querySelector('#contact-message')!, { target: { value: 'Hi' } });
    fireEvent.change(screen.getByTestId('phone'), { target: { value: '+355 6' } });
    fireEvent.submit(container.querySelector('form')!);
    expect(vi.mocked(props.onChange).mock.calls.map(c => (c[0].target as HTMLInputElement).name)).toEqual(['name', 'email', 'subject', 'message']);
    expect(props.onPhoneChange).toHaveBeenCalledWith('+355 6');
    expect(props.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('errors, a submit failure and the sending state', () => {
    const { container } = setup({
      formData: form({ name: 'A', email: 'bad', phone: '12', message: 'Short' }), isSubmitting: true, submitError: 'Server down',
      errors: { name: 'Too short', email: 'Invalid email', phone: 'Invalid phone', subject: 'Pick one', message: 'Too short' },
    });
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.getByRole('alert').textContent).toBe('Server down');
    expect(screen.getByText('5/2000')).toBeTruthy();
  });

  it('advertising: page and placement, upload and replace', () => {
    const { container, props, rerender } = setup({ formData: form({ subject: 'advertising' }) });
    expect(container.querySelector('.rounded-2xl')!.outerHTML).toMatchSnapshot();
    expect((container.querySelector('#ad-page') as HTMLSelectElement).value).toBe('all');
    expect((container.querySelector('#ad-placement') as HTMLSelectElement).value).toBe('in-content');
    fireEvent.change(container.querySelector('#ad-page')!, { target: { value: 'blog' } });
    const file = new File(['x'], 'ad.png', { type: 'image/png' });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [file] } });
    expect(props.onAdImageSelect).toHaveBeenCalledWith(file);
    expect(input.value).toBe('');
    rerender(<ContactForm {...props} formData={form({ subject: 'advertising', adPage: 'blog', adPlacement: 'footer', adImageUrl: 'https://cdn.example/ad.png' })} isAdImageUploading />);
    expect(container.querySelector('.rounded-2xl')!.outerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByLabelText('contact:advertising.removeImage'));
    expect(props.onAdImageClear).toHaveBeenCalledTimes(1);
    expect(vi.mocked(props.onChange).mock.calls.map(c => (c[0].target as HTMLInputElement).name)).toEqual(['adPage']);
  });

  it('advertising without handlers: no remove button, a file is ignored', () => {
    const { container } = setup({
      formData: form({ subject: 'advertising', adImageUrl: 'https://cdn.example/ad.png' }), onAdImageSelect: undefined, onAdImageClear: undefined,
    });
    expect(screen.queryByLabelText('contact:advertising.removeImage')).toBeNull();
    expect(screen.getByText('contact:advertising.replaceImage')).toBeTruthy();
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['x'], 'a.png')] } });
    expect(input.value).toBe('');
  });
});
