import React from 'react';
import { useTranslation } from 'react-i18next';

const STEPS = [
  { n: 1, title: 'home:howItWorks.step1Title', desc: 'home:howItWorks.step1Desc', dot: 'bg-blue-600 shadow-blue-600/30' },
  { n: 2, title: 'home:howItWorks.step2Title', desc: 'home:howItWorks.step2Desc', dot: 'bg-emerald-600 shadow-emerald-600/30' },
  { n: 3, title: 'home:howItWorks.step3Title', desc: 'home:howItWorks.step3Desc', dot: 'bg-violet-600 shadow-violet-600/30' },
] as const;

/** The three steps on the showcase tablet, joined by a line, each in a soft card. */
export const ShowcaseSteps: React.FC = () => {
  const { t } = useTranslation(['home']);
  return (
    <ol className="relative grid grid-cols-3 gap-2 md:gap-3">
      <span aria-hidden="true" className="absolute left-[16%] right-[16%] top-4 h-px bg-gradient-to-r from-blue-200 via-emerald-200 to-violet-200 md:top-[18px]" />
      {STEPS.map((s) => (
        <li key={s.n} className="relative flex flex-col items-center text-center">
          <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white shadow-lg ring-4 ring-white md:h-9 md:w-9 md:text-sm ${s.dot}`}>{s.n}</span>
          <span className="mt-2 text-[10px] font-semibold text-slate-900 md:text-xs">{t(s.title)}</span>
          <span className="mt-0.5 line-clamp-2 text-[9px] leading-relaxed text-slate-500 md:text-[10px]">{t(s.desc)}</span>
        </li>
      ))}
    </ol>
  );
};
