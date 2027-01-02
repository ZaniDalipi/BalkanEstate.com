import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';

/** The seller's own words about the home. They are optional: without them there is no empty box. */
export const AboutHome: React.FC<{ description?: string }> = ({ description }) => {
  const { t } = useTranslation(['property']);
  if (!description?.trim()) return null;
  return (
    <div className="relative bg-white/70 backdrop-blur-md p-6 sm:p-8 rounded-2xl shadow-[0_8px_32px_rgba(0,0,0,0.08)] border border-white/60 overflow-hidden">
      {/* Glass effects */}
      <div className="absolute inset-0 bg-emerald-50/30 pointer-events-none" />
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />
      <div className="relative flex items-center gap-3 mb-5">
        <div className="relative w-10 h-10 rounded-xl bg-white/80 backdrop-blur-sm border border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_3px_rgba(0,0,0,0.06)] flex items-center justify-center">
          <SoftIcon name="home" className="w-7 h-7" />
        </div>
        <h3 className="text-lg sm:text-xl font-bold text-neutral-900">{t('details.about')}</h3>
      </div>
      <div className="relative prose prose-neutral max-w-none text-neutral-600 leading-relaxed whitespace-pre-wrap">
        {description}
      </div>
    </div>
  );
};
