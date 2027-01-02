/** The window for a join code: clicking outside, Esc, X or Cancel never throws away a typed code without asking. */
import { QueryClientProvider } from '@tanstack/react-query';
import { createTestQueryClient } from '@/src/tests/test-utils';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('react-i18next', async (original) => ({
  ...(await original<object>()),
  useTranslation: () => ({ t: (key: string, text?: unknown) => (typeof text === 'string' ? text : key) }),
}));
vi.mock('@/services/apiService', () => ({ getAgencies: async () => ({ agencies: [] }) }));

const { default: InvitationCodeModal } = await import('@/components/InvitationCodeModal');
const { default: AgentLicenseModal } = await import('@/components/shared/AgentLicenseModal');

const onClose = vi.fn();
const backdrop = (): HTMLElement => document.querySelector<HTMLElement>('.fixed.inset-0')!;
const asked = () => screen.queryByText('Discard Changes?');
beforeEach(() => onClose.mockClear());

describe('the join code window', () => {
  const open = (onSubmit = vi.fn()) =>
    render(<QueryClientProvider client={createTestQueryClient()}><InvitationCodeModal isOpen onClose={onClose} onSubmit={onSubmit} agencyName="Adria Homes" /></QueryClientProvider>);
  const type = () => fireEvent.change(screen.getByRole('textbox'), { target: { value: 'AGY-ADRIAH-KIYOF5' } });

  it.each([
    ['a click outside', () => fireEvent.click(backdrop())],
    ['Esc', () => fireEvent.keyDown(document.body, { key: 'Escape' })],
    ['Cancel', () => fireEvent.click(screen.getByText('common:cancel'))],
  ])('asks after %s and keeps the code', (_, leave) => {
    open();
    type();
    leave();
    expect(asked()).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Keep Editing'));
    expect(asked()).toBeNull();
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('AGY-ADRIAH-KIYOF5');
  });

  it('closes after "Discard"', () => {
    open();
    type();
    fireEvent.click(backdrop());
    fireEvent.click(screen.getByText('Discard'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Esc on the question goes back to the form', () => {
    open();
    type();
    fireEvent.click(backdrop());
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(asked()).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes at once when nothing was typed', () => {
    open();
    fireEvent.click(backdrop());
    expect(asked()).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('the "become an agent" window', () => {
  it('asks once something was filled in', async () => {
    render(<AgentLicenseModal isOpen onClose={onClose} onSubmit={vi.fn()} hasProSubscription />);
    fireEvent.change((await screen.findAllByRole('textbox'))[0], { target: { value: '123' } });
    fireEvent.click(backdrop());
    expect(asked()).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('Discard'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
