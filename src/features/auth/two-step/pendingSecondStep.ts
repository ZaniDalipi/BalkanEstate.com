import { create } from 'zustand';

/** What the server gives an admin after the first step, in place of a session. */
export interface PendingSecondStep {
  /** `setup`: no authenticator app is connected yet. */
  mode: 'code' | 'setup';
  ticket: string;
}

interface SecondStepStore {
  pending: PendingSecondStep | null;
  open: (pending: PendingSecondStep) => void;
  close: () => void;
}

/** Any way of signing in opens the second step here; `SecondStepDialog` shows it. In memory only. */
export const useSecondStepStore = create<SecondStepStore>((set) => ({
  pending: null,
  open: (pending) => set({ pending }),
  close: () => set({ pending: null }),
}));

export const readSecondStep = (value: unknown): PendingSecondStep | null => {
  if (typeof value !== 'object' || value === null || !('ticket' in value) || !('mode' in value)) return null;
  const { ticket, mode } = value;
  return typeof ticket === 'string' && ticket !== '' && (mode === 'code' || mode === 'setup') ? { ticket, mode } : null;
};

/** The first step went well, and the dialog for the second one is open. Not a failure to show. */
export class SecondStepNeeded extends Error {
  readonly code = 'SECOND_STEP_NEEDED';
  constructor() { super('A second step is needed to sign in'); }
}

export const isSecondStepNeeded = (error: unknown): boolean => error instanceof SecondStepNeeded;

/** For every sign-in answer: opens the second step when the server asks for one, and stops the sign-in there. */
export const stopForSecondStep = (response: { secondStep?: unknown }): void => {
  const pending = readSecondStep(response.secondStep);
  if (!pending) return;
  useSecondStepStore.getState().open(pending);
  throw new SecondStepNeeded();
};
