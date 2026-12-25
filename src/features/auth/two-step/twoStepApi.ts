import { apiRequest, tokenService } from '@/src/shared/api';
import type { User } from '@/src/shared/types';

export interface AppSetup { secret: string; otpauthUrl: string }
export interface TwoStepStatus { enabled: boolean; since?: string; recoveryCodesLeft: number }

const send = <T,>(path: string, body: Record<string, string>, requiresAuth = false): Promise<T> =>
  apiRequest<T>(path, { method: 'POST', body, requiresAuth, encryptResponse: true });

const signedIn = <T extends { accessToken: string }>(answer: T): T => {
  tokenService.setAccessToken(answer.accessToken);
  return answer;
};

export const startSetup = (ticket: string): Promise<AppSetup> => send('/auth/two-step/setup', { ticket });

export const confirmSetup = async (ticket: string, code: string): Promise<{ user: User; recoveryCodes: string[] }> =>
  signedIn(await send<{ accessToken: string; user: User; recoveryCodes: string[] }>('/auth/two-step/confirm', { ticket, code }));

export const verifyCode = async (ticket: string, code: string): Promise<User> =>
  signedIn(await send<{ accessToken: string; user: User }>('/auth/two-step/verify', { ticket, code })).user;

export const getTwoStepStatus = (): Promise<TwoStepStatus> => apiRequest('/auth/two-step', { requiresAuth: true });

export const renewRecoveryCodes = async (code: string): Promise<string[]> =>
  (await send<{ recoveryCodes: string[] }>('/auth/two-step/recovery-codes', { code }, true)).recoveryCodes;

/** For a new phone: removes the app and signs out everywhere. */
export const replaceApp = (code: string): Promise<{ removed: boolean }> => send('/auth/two-step/replace', { code }, true);
