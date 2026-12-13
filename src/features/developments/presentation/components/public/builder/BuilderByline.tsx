import React from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react';
import type { DevelopmentBuilder } from '../../../../domain/types';
import { BuilderLogo } from './BuilderLogo';
import { isAgencyCompany } from '../../../../domain/companyLabel';

/** "Built by [logo] Company ›" under the residence name; jumps to the builder section. */
export const BuilderByline: React.FC<{ builder?: DevelopmentBuilder; onOpen: () => void }> = ({ builder, onOpen }) => {
  const { t } = useTranslation('developments');
  if (!builder?.name) return null;
  return (
    <button
      type="button"
      onClick={onOpen}
      className="thumb-glass relative mt-3 inline-flex min-h-[52px] max-w-full items-center gap-3 rounded-full py-1.5 pl-1.5 pr-4 transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary motion-reduce:transition-none"
    >
      <BuilderLogo name={builder.name} url={builder.logo?.url} size={42} className="rounded-full" />
      <span className="flex min-w-0 flex-col text-left leading-tight">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">{isAgencyCompany(builder) ? t('builderPublic.companyBy', 'By') : t('builderPublic.builtBy', 'Built by')}</span>
        <span className="truncate text-base font-bold text-slate-900 sm:text-lg">{builder.name}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
    </button>
  );
};
