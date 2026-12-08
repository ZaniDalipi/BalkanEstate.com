import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { TONE_CLASSES, type ShowcaseTone } from './showcaseTones';

interface ShowcaseFeatureTileProps {
  icon: SoftIconName;
  tone: ShowcaseTone;
  title: string;
  description: string;
  /** Opens where the feature lives. Without it the tile shows `children` as its action instead. */
  onOpen?: () => void;
  children?: React.ReactNode;
}

const TILE = 'group flex min-h-[44px] flex-col rounded-2xl border border-slate-200/70 bg-white p-3 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:p-4';
const LIFT = 'transition-[translate,box-shadow,border-color,scale] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-14px_rgba(15,23,42,0.25)] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none';

/** One feature on the showcase tablet: the icon on a soft tinted tile, a title, two lines, and what it does. */
export const ShowcaseFeatureTile: React.FC<ShowcaseFeatureTileProps> = ({ icon, tone, title, description, onOpen, children }) => {
  const { t } = useTranslation(['home']);
  const c = TONE_CLASSES[tone];
  const body = (
    <>
      <span className={`mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl ring-1 md:h-10 md:w-10 ${c.tile}`}>
        <SoftIcon name={icon} className="h-5 w-5 md:h-6 md:w-6" />
      </span>
      <span className="text-[11px] font-semibold leading-tight text-slate-900 md:text-[13px]">{title}</span>
      <span className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-slate-500 md:text-[11px]">{description}</span>
    </>
  );
  if (!onOpen) {
    return (
      <div className={TILE}>
        {body}
        <div className="mt-auto pt-2">{children}</div>
      </div>
    );
  }
  return (
    <button type="button" onClick={onOpen} className={`${TILE} ${LIFT} ${c.hover}`}>
      {body}
      <span className={`mt-auto inline-flex items-center gap-1 pt-2 text-[10px] font-semibold md:text-[11px] ${c.link}`}>
        {t('home:showcase.explore', 'Explore')}
        <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">&rarr;</span>
      </span>
    </button>
  );
};
