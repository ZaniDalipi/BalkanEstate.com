import { apiRequest } from '@/src/shared/api';
import type { ChangeConfirmation } from '@/src/shared/api/changeConfirmation';

/** Proves to the server that it is still the admin, with the password or a code. */
export const confirmChange = (proof: { password: string } | { code: string }): Promise<ChangeConfirmation> =>
  apiRequest('/auth/confirm-change', { method: 'POST', body: proof, requiresAuth: true, encryptResponse: true });
