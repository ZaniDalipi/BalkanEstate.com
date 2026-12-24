import React from 'react';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { cn } from '@/src/shared/utils/cn';
import { telHref } from '../../../../../domain/builderLinks';

/** "Prefer to talk? 📞 +389 …" — the sales number as a link beside the inquiry form. Nothing without a number. */
export const PreferToCall: React.FC<{ phone?: string; label: string; centered?: boolean }> = ({ phone, label, centered }) => {
  const { t } = useTranslation('developments');
  const tel = telHref(phone);
  if (!tel) return null;
  return (
    <p className={cn('mt-3 flex flex-wrap items-center gap-x-2 text-sm text-slate-600', centered && 'justify-center')}>
      {label}
      <a
        href={tel}
        aria-label={t('story.bar.callNumber', { phone, defaultValue: 'Call {{phone}}' })}
        className="inline-flex min-h-[44px] items-center gap-1.5 font-bold tabular-nums text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Phone className="h-4 w-4" aria-hidden="true" />
        {phone}
      </a>
    </p>
  );
};
