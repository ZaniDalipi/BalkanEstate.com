/** The appraisal request dialog on the agent profile: a labelled modal; typing fills the form; Esc and the close button close it. */
import React, { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import AppraisalDialog from '@/src/features/agents/presentation/components/contact/AppraisalDialog';
import { EMPTY_APPRAISAL } from '@/src/features/agents/domain/agentProfile';

const Harness: React.FC<{ onClose: () => void; onSubmit: (e: React.FormEvent) => void }> = ({ onClose, onSubmit }) => {
  const [form, setForm] = useState(EMPTY_APPRAISAL);
  return <AppraisalDialog form={form} onChange={setForm} isSubmitting={false} onSubmit={onSubmit} onClose={onClose} />;
};

describe('appraisal request dialog', () => {
  it('is a labelled modal', () => {
    render(<Harness onClose={vi.fn()} onSubmit={vi.fn()} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe('profilePage.appraisalModal.title');
  });

  it('typing fills the form and submitting sends it', () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(<Harness onClose={vi.fn()} onSubmit={onSubmit} />);
    const address = screen.getByPlaceholderText('profilePage.appraisalModal.enterAddress') as HTMLInputElement;
    fireEvent.change(address, { target: { value: 'Rr. Durresit 1' } });
    expect(address.value).toBe('Rr. Durresit 1');
    fireEvent.submit(address.closest('form')!);
    expect(onSubmit).toHaveBeenCalled();
  });

  it('Esc and the named close button close it', () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} onSubmit={vi.fn()} />);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
