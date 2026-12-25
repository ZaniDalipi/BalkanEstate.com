import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { askForConfirmation, cancelConfirmation, confirmationHeader } from '@/src/shared/api/changeConfirmation';
import ConfirmChangeDialog from './ConfirmChangeDialog';

vi.mock('react-i18next', async (original) => ({
  ...(await original<typeof import('react-i18next')>()),
  useTranslation: () => ({
    t: (_key: string, fallback: string, values: Record<string, unknown> = {}) => fallback.replace(/{{(\w+)}}/g, (_, name: string) => String(values[name])),
  }),
}));
const confirmChange = vi.hoisted(() => vi.fn());
vi.mock('./confirmChangeApi', () => ({ confirmChange }));

const PROOF = { confirmation: 'proof', validForSeconds: 60 };
const refusal = (code: string, details = {}): Error => Object.assign(new Error('raw server text'), { code, details });
const press = (name: string): void => { fireEvent.click(screen.getByRole('button', { name })); };
const typePassword = (value: string): void => { fireEvent.change(screen.getByLabelText('Password'), { target: { value } }); };

describe('The confirmation before a change', () => {
  let answer: Promise<void>;
  beforeEach(() => {
    confirmChange.mockReset();
    answer = askForConfirmation(confirmationHeader());
    answer.catch(() => undefined);
    render(<ConfirmChangeDialog />);
  });
  afterEach(() => cancelConfirmation('over'));

  it('goes on after the password', async () => {
    confirmChange.mockResolvedValue(PROOF);
    expect(document.activeElement).toBe(screen.getByLabelText('Password'));
    typePassword('secret');
    press('Confirm');
    await answer;
    expect(confirmChange).toHaveBeenCalledWith({ password: 'secret' });
    expect(confirmationHeader()).toEqual({ 'X-Change-Confirmation': 'proof' });
  });

  it('says what is wrong next to the field', async () => {
    press('Confirm');
    expect(screen.getByRole('alert').textContent).toBe('Type your password.');
    expect(confirmChange).not.toHaveBeenCalled();

    confirmChange.mockRejectedValue(refusal('INCORRECT_PASSWORD'));
    typePassword('wrong');
    press('Confirm');
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('That password is not right.'));
  });

  it('counts down after too many wrong tries', async () => {
    confirmChange.mockRejectedValue(refusal('RATE_LIMITED', { retryAfter: 300 }));
    typePassword('wrong');
    press('Confirm');
    expect((await screen.findByRole('timer')).textContent).toBe('5:00');
    expect((screen.getByRole('button', { name: 'Confirm' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('takes a code from the app instead', async () => {
    confirmChange.mockResolvedValue(PROOF);
    press('Use a code from my app');
    fireEvent.change(screen.getByLabelText('6-digit code'), { target: { value: '123456' } });
    press('Confirm');
    await answer;
    expect(confirmChange).toHaveBeenCalledWith({ code: '123456' });
  });

  it('asks an account without a password for the code', async () => {
    confirmChange.mockRejectedValue(refusal('NO_PASSWORD'));
    typePassword('x');
    press('Confirm');
    expect(await screen.findByLabelText('6-digit code')).toBeTruthy();
  });

  it.each([['the button', () => press('Cancel')], ['Esc', () => fireEvent.keyDown(document.body, { key: 'Escape' })]])('cancels with %s', async (_name, cancel) => {
    cancel();
    await expect(answer).rejects.toThrow('Nothing was changed, because you did not confirm it.');
    expect(confirmChange).not.toHaveBeenCalled();
  });
});
