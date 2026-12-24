/**
 * Characterization of the admin "How it works" content form before its split:
 * the markup for each content type (snapshots), the submit gate and what the
 * fields and editors call. The test i18n setup renders translation keys.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import HowItWorksManagerForm from '@/src/features/admin/presentation/components/HowItWorksManagerForm';
import type { HowItWorksFormData } from '@/src/features/admin/presentation/hooks/useHowItWorksManager';

const base: HowItWorksFormData = {
  key: 'getting-started', type: 'video', contentType: 'video', url: 'https://www.youtube.com/embed/abc123',
  title: 'Start here', description: 'First steps', subsection: '', category: '', order: 2,
  steps: [
    { stepNumber: 1, title: 'Sign up', description: 'Make an account', icon: 'user', duration: '1 min', tips: [] },
    { stepNumber: 2, title: 'Search', description: 'Find a home', icon: 'search', duration: '', tips: [] },
  ],
  faqs: [{ question: 'Is it free?', answer: 'Yes', order: 0 }],
  features: ['Saved searches', 'Alerts'],
  estimatedTime: '5 min', difficulty: 'easy', tags: [],
};

const props = (form: Partial<HowItWorksFormData> = {}, over: Record<string, unknown> = {}) => ({
  editingItem: null, formData: { ...base, ...form }, setFormData: vi.fn(), formError: null,
  onClose: vi.fn(), onSubmit: vi.fn((e: React.FormEvent) => e.preventDefault()),
  addStep: vi.fn(), updateStep: vi.fn(), removeStep: vi.fn(), moveStep: vi.fn(),
  addFAQ: vi.fn(), updateFAQ: vi.fn(), removeFAQ: vi.fn(),
  addFeature: vi.fn(), updateFeature: vi.fn(), removeFeature: vi.fn(),
  ...over,
});

const submit = () => screen.getByText('admin:howItWorks.addContent').closest('button') as HTMLButtonElement;

describe('HowItWorksManagerForm (characterization)', () => {
  it.each(['video', 'guide', 'faq', 'feature'] as const)('markup for %s content', (contentType) => {
    const { container } = render(<HowItWorksManagerForm {...props({ contentType })} />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('markup when editing, with an error and empty lists', () => {
    const { container } = render(<HowItWorksManagerForm {...props(
      { contentType: 'guide', steps: [], url: 'placeholder' },
      { editingItem: { id: 'c1' }, formError: 'Title is required' },
    )} />);
    expect(container.innerHTML).toMatchSnapshot();
    expect(screen.getByRole('alert').textContent).toBe('Title is required');
  });

  it('the submit gate', () => {
    const { rerender } = render(<HowItWorksManagerForm {...props()} />);
    expect(submit().disabled).toBe(false);
    rerender(<HowItWorksManagerForm {...props({ key: '' })} />);
    expect(submit().disabled).toBe(true);
    rerender(<HowItWorksManagerForm {...props({ url: '' })} />);
    expect(submit().disabled).toBe(true);
    rerender(<HowItWorksManagerForm {...props({ contentType: 'guide', steps: [] })} />);
    expect(submit().disabled).toBe(true);
    rerender(<HowItWorksManagerForm {...props({ contentType: 'faq', faqs: [] })} />);
    expect(submit().disabled).toBe(true);
    rerender(<HowItWorksManagerForm {...props({ contentType: 'feature', features: [] })} />);
    expect(submit().disabled).toBe(false);
  });

  it('content type, text fields and the YouTube paste write the form', () => {
    // Apply each update at once: the handlers read the event when the updater runs.
    let last: HowItWorksFormData = base;
    const setFormData = vi.fn((u: React.SetStateAction<HowItWorksFormData>) => { last = typeof u === 'function' ? u(base) : u; });
    render(<HowItWorksManagerForm {...props({}, { setFormData })} />);
    fireEvent.click(screen.getByText('admin:lists.howItWorksContentTypes.guide'));
    expect(last.contentType).toBe('guide');
    fireEvent.change(screen.getByDisplayValue('Start here'), { target: { value: 'New title' } });
    expect(last.title).toBe('New title');
    const url = screen.getByPlaceholderText('https://www.youtube.com/watch?v=VIDEO_ID');
    fireEvent.paste(url, { clipboardData: { getData: () => 'https://www.youtube.com/watch?v=xyz789ABCDE' } });
    expect(last.url).toBe('https://www.youtube.com/embed/xyz789ABCDE');
    fireEvent.change(screen.getByDisplayValue('2'), { target: { value: '7' } });
    expect(last.order).toBe(7);
  });

  it('the guide, FAQ and feature editors call their handlers', () => {
    const g = props({ contentType: 'guide' });
    const { unmount } = render(<HowItWorksManagerForm {...g} />);
    fireEvent.change(screen.getByDisplayValue('Sign up'), { target: { value: 'Join' } });
    expect(g.updateStep).toHaveBeenCalledWith(0, 'title', 'Join');
    const buttons = screen.getAllByRole('button');
    const before = g.moveStep.mock.calls.length + g.removeStep.mock.calls.length + g.addStep.mock.calls.length;
    buttons.forEach((b) => { if (b.getAttribute('type') === 'button' && !b.textContent) fireEvent.click(b); });
    expect(g.moveStep.mock.calls.length + g.removeStep.mock.calls.length).toBeGreaterThan(before);
    expect(g.moveStep.mock.calls).toMatchSnapshot();
    expect(g.removeStep.mock.calls).toMatchSnapshot();
    unmount();

    const f = props({ contentType: 'faq' });
    const r2 = render(<HowItWorksManagerForm {...f} />);
    fireEvent.change(screen.getByDisplayValue('Is it free?'), { target: { value: 'Cost?' } });
    expect(f.updateFAQ).toHaveBeenCalledWith(0, 'question', 'Cost?');
    r2.unmount();

    const x = props({ contentType: 'feature' });
    render(<HowItWorksManagerForm {...x} />);
    fireEvent.change(screen.getByDisplayValue('Alerts'), { target: { value: 'Push alerts' } });
    expect(x.updateFeature).toHaveBeenCalledWith(1, 'Push alerts');
  });

  it('cancel closes and submit sends', () => {
    const p = props();
    render(<HowItWorksManagerForm {...p} />);
    fireEvent.click(screen.getByText('common:cancel'));
    expect(p.onClose).toHaveBeenCalled();
    fireEvent.click(submit());
    expect(p.onSubmit).toHaveBeenCalled();
  });
});
