import { AppError } from '../../../shared/http';
import { countAttempt, secondsToWait } from '../../identity';

/** Codes are short enough to guess: unknown ones are counted per account, and after too many every code waits. */
export const refuseGuessers = async (userId: string): Promise<void> => {
  if ((await secondsToWait('promo.code', userId)) > 0) {
    throw new AppError(429, 'TOO_MANY_ATTEMPTS', 'Too many codes tried. Please wait a few minutes and try again.');
  }
};
export const countUnknownCode = async (userId: string): Promise<void> => { await countAttempt('promo.code', userId); };
