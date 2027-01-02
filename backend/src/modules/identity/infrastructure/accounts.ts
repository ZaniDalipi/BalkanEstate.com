import type { User } from '../../users/models';

type AccountModel = typeof User;

let resolve: (() => AccountModel) | null = null;

/**
 * The users module owns the account collection; identity reads and writes only its
 * sign-in fields (sessions, password, email checks). The composition root (and the
 * test setup) hands the model over, so identity never imports the users module's models.
 */
export const setAccountModel = (get: () => AccountModel): void => {
  resolve = get;
};

export const accounts = (): AccountModel => {
  if (!resolve) throw new Error('No account model: call setAccountModel at start-up');
  return resolve();
};
