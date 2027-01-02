import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { usePlanDate } from '@/src/features/my-plan/presentation/hooks/usePlanDate';
import { SoftIcon } from '@/src/shared/illustrations';
import type { MonthlyLimit } from '../../domain/usage';
import AskForMore from './AskForMore';

const TITLES: Record<MonthlyLimit, string> = {
  ai_messages: "You've used all {{allowed}} AI messages for this month", ai_insights: "You've used all {{allowed}} insights for this month",
  image_descriptions: "You've used all {{allowed}} AI photo descriptions for this month", room_styles: "You've used all {{allowed}} room styles for this month",
};

interface Props {
  name: MonthlyLimit;
  allowed: number;
  renewsAt: string | null;
  /** They have no paid plan yet, which would give more. */
  proHelps: boolean;
  /** Before going to the plans, such as closing the window this is in. */
  onLeave?: () => void;
  /** It is inside a window already. */
  atOnce?: boolean;
  className?: string;
}

/** A monthly amount is used up: when new ones start, and what helps before then. */
const LimitNotice: React.FC<Props> = ({ name, allowed, renewsAt, proHelps, onLeave, atOnce, className = '' }) => {
  const { t } = useTranslation(['usage']);
  const date = usePlanDate()(renewsAt);
  return (
    <div role="status" className={`flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-start ${className}`}>
      <SoftIcon name="clock" className="h-9 w-9 flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-neutral-900">{t(`usage:reached.${name}`, { defaultValue: TITLES[name], allowed })}</p>
        <p className="mt-1 text-sm text-neutral-700">
          {date && `${t('usage:newOn', { defaultValue: 'New ones start on {{date}}.', date })} `}
          {proHelps ? t('usage:helpPro', 'Need more now? Get Pro, or ask our team.') : t('usage:helpAsk', 'Need more before then? Ask our team.')}
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-start">
          {proHelps && (
            <button type="button" onClick={() => { onLeave?.(); navigate(paths.pricing()); }}
              className="min-h-[44px] rounded-lg bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-dark">{t('usage:getPro', 'Get Pro')}</button>
          )}
          <AskForMore name={name} atOnce={atOnce} className="sm:min-w-[10rem]" />
        </div>
      </div>
    </div>
  );
};

export default LimitNotice;
