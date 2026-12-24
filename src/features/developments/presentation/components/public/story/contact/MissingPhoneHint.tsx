import React from 'react';
import { useTranslation } from 'react-i18next';
import { PhoneOff } from 'lucide-react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { cn } from '@/src/shared/utils/cn';
import type { Development } from '../../../../../domain/types';
import { ownsResidence, salesPhone } from '../../../../../domain/salesPhone';

interface MissingPhoneHintProps {
  development: Pick<Development, 'id' | 'ownerId' | 'agencyId' | 'contact' | 'builder'>;
  className?: string;
}

/**
 * Only the residence's owner sees this, and only while buyers have no number
 * to call: why the Call buttons are missing and a link to add one (Details &
 * settings → sales contact). Buyers never see it; they still have the inquiry.
 */
export const MissingPhoneHint: React.FC<MissingPhoneHintProps> = ({ development, className }) => {
  const { t } = useTranslation('developments');
  const { state } = useAppContext();
  if (salesPhone(development) || !ownsResidence(development, state.currentUser)) return null;

  return (
    <p className={cn('flex items-start gap-2.5 rounded-2xl bg-amber-50 px-3.5 pb-1 pt-2.5 text-[13px] leading-snug text-amber-900 ring-1 ring-inset ring-amber-200', className)}>
      <PhoneOff className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="flex min-w-0 flex-col items-start">
        {t('story.ownerNoPhone', 'Only you see this: buyers have no number to call, so the Call buttons are hidden.')}
        <button
          type="button"
          onClick={() => navigate(`${paths.developmentManage(development.id)}?tab=settings`)}
          className="inline-flex min-h-[44px] items-center font-semibold text-amber-950 underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
        >
          {t('story.ownerAddPhone', 'Add a sales phone')}
        </button>
      </span>
    </p>
  );
};
