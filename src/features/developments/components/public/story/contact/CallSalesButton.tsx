import React from 'react';
import { useTranslation } from 'react-i18next';
import { Phone } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { telHref } from '../../../../utils/builderLinks';

const VARIANT = {
  /** On a white page. */
  outline: 'border border-slate-300 bg-white text-slate-900 hover:border-primary hover:text-primary focus-visible:ring-primary',
  /** Over a photo. */
  glass: 'border border-white/30 bg-black/35 text-white backdrop-blur-md hover:bg-black/50 focus-visible:ring-white',
  /** Beside a dark primary button. */
  soft: 'bg-primary/[0.08] text-primary hover:bg-primary/15 focus-visible:ring-primary',
} as const;

interface CallSalesButtonProps {
  phone?: string;
  variant: keyof typeof VARIANT;
  /** 'pill' (default) or 'block': the rounded-xl shape of the buttons it sits beside. */
  shape?: 'pill' | 'block';
  /** Layout only (margins, flex); size, shape and display come from the props. */
  className?: string;
}

/**
 * The sales phone number as a button that opens the dialer, so it can sit
 * wherever buyers look first (top bar, chapter bar, title strip). Renders
 * nothing without a number that can be dialled.
 */
export const CallSalesButton: React.FC<CallSalesButtonProps> = ({ phone, variant, shape = 'pill', className }) => {
  const { t } = useTranslation('developments');
  const tel = telHref(phone);
  if (!tel) return null;
  return (
    <a
      href={tel}
      aria-label={t('story.bar.callNumber', { phone, defaultValue: 'Call {{phone}}' })}
      className={cn(
        'inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap px-4 text-sm font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2',
        shape === 'pill' ? 'rounded-full' : 'rounded-xl',
        VARIANT[variant],
        className
      )}
    >
      <Phone className="h-4 w-4" aria-hidden="true" />
      {phone}
    </a>
  );
};
