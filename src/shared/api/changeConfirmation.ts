import { create } from 'zustand';

/**
 * The server makes an admin prove who they are before every change
 * (403 CONFIRMATION_REQUIRED). The HTTP client then asks here, a dialog
 * answers, and the request is sent again with the confirmation. In memory only.
 */

export interface ChangeConfirmation { confirmation: string; validForSeconds: number }

interface ConfirmationStore { isAsking: boolean }
export const useConfirmationStore = create<ConfirmationStore>(() => ({ isAsking: false }));

/** So that a confirmation does not run out on its way to the server. */
const TRAVEL_MS = 3_000;

let held: { token: string; until: number } | null = null;
let question: { answer: Promise<void>; settle: (failure?: Error) => void } | null = null;

export type ConfirmationHeader = { 'X-Change-Confirmation'?: string };

export const confirmationHeader = (): ConfirmationHeader =>
  held && held.until > Date.now() ? { 'X-Change-Confirmation': held.token } : {};

export class ConfirmationCancelled extends Error {
  readonly code = 'CONFIRMATION_CANCELLED';
}

export const isConfirmationRequired = (status: number, body: unknown): boolean =>
  status === 403 && typeof body === 'object' && body !== null && 'code' in body && body.code === 'CONFIRMATION_REQUIRED';

/**
 * Opens the dialog; `sent` is what the refused request carried. Requests that
 * are refused while it is open wait for the same answer, and one that left just
 * before the answer goes on with it.
 */
export const askForConfirmation = (sent: ConfirmationHeader): Promise<void> => {
  if (question) return question.answer;
  const current = confirmationHeader()['X-Change-Confirmation'];
  if (current && current !== sent['X-Change-Confirmation']) return Promise.resolve();
  held = null;
  let settle: (failure?: Error) => void = () => undefined;
  const answer = new Promise<void>((resolve, reject) => { settle = (failure) => (failure ? reject(failure) : resolve()); });
  question = { answer, settle };
  useConfirmationStore.setState({ isAsking: true });
  return answer;
};

const close = (failure?: Error): void => {
  const open = question;
  question = null;
  useConfirmationStore.setState({ isAsking: false });
  open?.settle(failure);
};

export const acceptConfirmation = ({ confirmation, validForSeconds }: ChangeConfirmation): void => {
  held = { token: confirmation, until: Date.now() + validForSeconds * 1000 - TRAVEL_MS };
  close();
};

/** `message` is what the page shows for the change that did not happen. */
export const cancelConfirmation = (message: string): void => close(new ConfirmationCancelled(message));
