/**
 * Characterization of the join-an-agency code dialog before its split:
 * coupon and invitation modes (the invitation one needs Pro, with a notice
 * and a link to the plans); the format hints while typing, the switch to
 * invitation on "AGY-"; what submit sends, blocks or shows (empty, a
 * full-length bad code, a short code, a failure); the resets on close, on
 * a mode change and when the dialog closes from outside. The Modal is
 * stubbed to its children and a close button.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import InvitationCodeModal from '@/src/features/agencies/presentation/components/InvitationCodeModal';
import { navigate } from '@/src/app/router/navigation';

vi.mock('@/src/shared/components/classic/Modal', () => ({
  default: ({ isOpen, onClose, children }: { isOpen: boolean; onClose: () => void; children: React.ReactNode }) =>
    isOpen ? <div data-testid="modal"><button data-testid="modal-close" onClick={onClose} />{children}</div> : null,
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: vi.fn() }));

const setup = (over: Partial<React.ComponentProps<typeof InvitationCodeModal>> = {}) => {
  const props = { isOpen: true, onClose: vi.fn(), onSubmit: vi.fn(async (code: string) => { void code; }), agencyName: 'Adriatic', ...over };
  return { props, ...render(<InvitationCodeModal {...props} />) };
};
const input = () => screen.getByRole('textbox') as HTMLInputElement;
const type = (v: string) => fireEvent.change(input(), { target: { value: v } });
const hint = (c: HTMLElement) => c.querySelector('.min-h-\\[20px\\] p')!;

describe('InvitationCodeModal (characterization)', () => {
  it('coupon mode by default, then the coupon format hints', () => {
    const { container } = setup();
    expect(container.innerHTML).toMatchSnapshot();
    type('ab');
    expect(input().value).toBe('AB');
    expect(hint(container).textContent).toBe('agencies:ui.invitationCodeModal.keepTypingXxxXxxxxxxx');
    type('ABCDEFGHIJKL');
    expect(hint(container).textContent).toBe('agencies:ui.invitationCodeModal.invalidFormatExpectedXxxXxxxxxxx');
    type('abc-12345678');
    expect(hint(container).textContent).toBe('invitationCode.validCouponFormat');
    expect(container.querySelector('form')!.innerHTML).toMatchSnapshot();
    type('');
    expect(hint(container).textContent).toBe('agencies:ui.invitationCodeModal.formatAbcXxxxxxxx');
  });

  it('typing AGY- switches to an invitation code, with its hints', () => {
    const { container } = setup();
    type('AGY');
    expect(screen.getByText('invitationCode.agentRegistrationCode')).toBeTruthy();
    expect(hint(container).textContent).toBe('agencies:ui.invitationCodeModal.keepTypingXxxXxxxxxxx');
    type('agy-');
    expect(screen.getByText('invitationCode.invitationCodeLabel')).toBeTruthy();
    expect(input().maxLength).toBe(18);
    expect(hint(container).textContent).toBe('agencies:ui.invitationCodeModal.keepTypingAgyXxxxxxXxxxxx');
    // A well-formed code is 17 characters but the minimum is 18, so it still
    // reads "keep typing" (and an 18th character makes it invalid): pinned.
    type('AGY-ABC123-DEF456');
    expect(hint(container).textContent).toBe('agencies:ui.invitationCodeModal.keepTypingAgyXxxxxxXxxxxx');
    type('AGY-ABC123-DEF4567');
    expect(hint(container).textContent).toBe('agencies:ui.invitationCodeModal.invalidFormatExpectedAgyXxxxxx');
    type('AGY-ABC123-DEF456');
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('submit: empty, a full-length bad code, a short code, success', async () => {
    const { container, props } = setup();
    fireEvent.submit(container.querySelector('form')!);
    expect(screen.getByText('invitationCode.enterCode')).toBeTruthy();
    type('ABCDEFGHIJKL');
    await act(async () => { fireEvent.submit(container.querySelector('form')!); });
    expect(container.querySelector('.animate-shake')!.textContent).toBe('agencies:ui.invitationCodeModal.invalidFormatExpectedXxxXxxxxxxx');
    expect(props.onSubmit).not.toHaveBeenCalled();
    type('ab');
    await act(async () => { fireEvent.submit(container.querySelector('form')!); });
    type('abc-12345678');
    await act(async () => { fireEvent.click(screen.getByText('invitationCode.redeemCoupon')); });
    expect(vi.mocked(props.onSubmit).mock.calls).toEqual([['AB'], ['ABC-12345678']]);
    expect(props.onClose).toHaveBeenCalledTimes(2);
  });

  it('submit: a failure shows its message; a non-Error shows the fallback; busy blocks closing', async () => {
    let reject: (e: unknown) => void = () => {};
    const onSubmit = vi.fn(() => new Promise<void>((_, r) => { reject = r; }));
    const { container, props } = setup({ onSubmit });
    type('ABC-12345678');
    await act(async () => { fireEvent.submit(container.querySelector('form')!); });
    expect(screen.getByText('invitationCode.verifying')).toBeTruthy();
    expect(input().disabled).toBe(true);
    fireEvent.click(screen.getByTestId('modal-close'));
    expect(props.onClose).not.toHaveBeenCalled();
    await act(async () => { reject(new Error('Code already used')); });
    expect(container.querySelector('.animate-shake')!.textContent).toBe('Code already used');
    await act(async () => { fireEvent.submit(container.querySelector('form')!); });
    await act(async () => { reject('nope'); });
    expect(container.querySelector('.animate-shake')!.textContent).toBe('invitationCode.verifyFailed');
    type('ABC-12345679');
    expect(container.querySelector('.animate-shake')).toBeNull();
  });

  it('without Pro: invitation disabled, a notice, and View Plans goes to the pricing page', () => {
    const { container, props } = setup({ hasProSubscription: false });
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('invitationCode.invitationCode').closest('button')!);
    expect(screen.getByText('invitationCode.agentRegistrationCode')).toBeTruthy();
    fireEvent.click(screen.getByText('invitationCode.viewPlans'));
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledWith('/subscribe');
  });

  it('a mode change, Cancel and closing from outside all reset the code', () => {
    const { props, rerender } = setup();
    type('ABC-1234');
    fireEvent.click(screen.getByText('invitationCode.invitationCode').closest('button')!);
    expect(input().value).toBe('');
    expect(screen.getByText('invitationCode.invitationCodeLabel')).toBeTruthy();
    type('AGY-1');
    fireEvent.click(screen.getByText('common:cancel'));
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(input().value).toBe('');
    expect(screen.getByText('invitationCode.agentRegistrationCode')).toBeTruthy();
    type('AGY-ABC');
    rerender(<InvitationCodeModal {...props} isOpen={false} />);
    rerender(<InvitationCodeModal {...props} isOpen />);
    expect(input().value).toBe('');
    expect(screen.getByText('invitationCode.agentRegistrationCode')).toBeTruthy();
  });
});
