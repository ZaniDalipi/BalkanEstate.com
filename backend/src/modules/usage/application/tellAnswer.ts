import { createNotificationWithPush } from '../../../services/engagementService';
import { adminLogger } from '../../../utils/logger';
import { LIMIT_WORDS } from '../domain/limits';
import type { ILimitRequest } from '../infrastructure/models/LimitRequest';
import type { Added } from './grantMore';

const day = (date: Date): string => date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const grantedText = ({ granted, name }: ILimitRequest, { until, codes }: Added): string => {
  const when = until ? ` You can use them until ${day(until)}.` : '';
  return `We added ${granted} ${LIMIT_WORDS[name]} to your account.${when}${codes?.length ? ` Your codes: ${codes.join(', ')}.` : ''}`;
};

/** Tells who asked. Never throws: the answer itself is already saved. */
export const tellAnswer = async (request: ILimitRequest, added?: Added): Promise<void> => {
  const what = LIMIT_WORDS[request.name];
  await createNotificationWithPush({
    userId: String(request.userId), type: added ? 'listing_limit_increased' : 'system', icon: added ? 'check-circle' : 'bell', priority: 'high',
    title: added ? `${request.granted} more ${what}` : `Your request for more ${what}`,
    message: added ? grantedText(request, added) : `We cannot add more right now.${request.reason ? ` ${request.reason}` : ''}`,
    data: { limit: request.name, actionUrl: '/account/subscription' },
  }).catch((error: unknown) => adminLogger.error('Telling about a limit request failed:', error instanceof Error ? error.message : error));
};
