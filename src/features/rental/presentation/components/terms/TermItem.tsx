import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';

interface TermItemProps {
  icon: SoftIconName;
  label: string;
  children: React.ReactNode;
  /** Takes both columns on wider screens. */
  wide?: boolean;
  iconClassName?: string;
  valueClassName?: string;
}

/** One term: icon, small label, bold value. */
export const TermItem: React.FC<TermItemProps> = ({ icon, label, children, wide, iconClassName = '', valueClassName = 'text-neutral-800' }) => (
  <div className={`flex items-start gap-3${wide ? ' sm:col-span-2' : ''}`}>
    <SoftIcon name={icon} className={`w-8 h-8 flex-shrink-0${iconClassName ? ` ${iconClassName}` : ''}`} />
    <div>
      <p className="text-xs text-neutral-500">{label}</p>
      <p className={`text-sm font-semibold ${valueClassName}`}>{children}</p>
    </div>
  </div>
);

/** A yes/no term; "no" greys the icon out. */
export const IncludedTerm: React.FC<{ icon: SoftIconName; label: string; included?: boolean }> = ({ icon, label, included }) => {
  const { t } = useTranslation(['rental']);
  return (
    <TermItem
      icon={icon}
      label={label}
      iconClassName={included ? '' : 'opacity-40 grayscale'}
      valueClassName={included ? 'text-green-700' : 'text-neutral-500'}
    >
      {included ? t('rental:details.yes') : t('rental:details.no')}
    </TermItem>
  );
};
