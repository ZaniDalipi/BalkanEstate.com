/** Why a 360° picture could not be added, on this side or by the server. Pure rules only. */
import { statusTextKey, type ApiErrorInfo } from '@/src/shared/api/apiErrorInfo';

/** The reasons there are words for, with the English ones. */
export const TOUR_PROBLEM_TEXT = {
  type: 'Use JPG, PNG or WebP pictures.',
  unreadable: 'This picture could not be opened.',
  shape: 'This is not a whole 360° picture: it must be twice as wide as high.',
  small: 'This 360° picture is too small: at least {{min}} pixels wide.',
  size: 'The picture is too large: {{maxMb}} MB at most.',
  full: 'A tour can have at most {{max}} rooms. Remove some first.',
  storage: 'Picture uploads are not available right now. Try again later.',
  tooMany: 'Too many attempts. Wait a minute and try again.',
  offline: 'No connection. Check your internet and try again.',
  server: 'Something went wrong on our side. Try again in a moment.',
} as const;
export type TourProblem = keyof typeof TOUR_PROBLEM_TEXT;

const BY_CODE: Record<string, TourProblem> = {
  PANORAMA_SHAPE: 'shape',
  PANORAMA_SMALL: 'small',
  LIMIT_FILE_SIZE: 'size',
  STORAGE_NOT_CONFIGURED: 'storage',
  TOUR_FULL: 'full',
};

/** The reason behind a refused request. */
export const problemOfRefusal = ({ code, status, network }: Pick<ApiErrorInfo, 'code' | 'status' | 'network'>): TourProblem => {
  if (code && BY_CODE[code]) return BY_CODE[code];
  const key = statusTextKey(status, network);
  return key === 'offline' || key === 'tooMany' ? key : 'server';
};
