import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import { SoftIcon } from '@/src/shared/illustrations';
import { rankLabel, rankMedal, type InvestmentGrade } from '../../../domain/suburbProfile';
import NeighbourhoodSourceLink from './NeighbourhoodSourceLink';

/** Name, local name, source link, rank, investment grade badge and close button. */
const SuburbDetailHeader: React.FC<{ suburb: SuburbEntry; grade: InvestmentGrade; onClose: () => void }> = ({
  suburb, grade, onClose,
}) => {
  const { t } = useTranslation();
  const { name, nameLocal, rank, sourceUrl } = suburb;
  const medal = rankMedal(rank);
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
          <h3 className="text-base font-bold text-neutral-900 truncate">{name}</h3>
        </div>
        {nameLocal && nameLocal !== name && (
          <p className="text-xs text-neutral-400 mt-0.5 ml-6 truncate">{nameLocal}</p>
        )}
        {sourceUrl && <NeighbourhoodSourceLink url={sourceUrl} />}
        <span className="inline-flex items-center gap-1 ml-6 mt-1 text-[10px] font-semibold text-neutral-500">
          {medal && <SoftIcon name={medal} className="w-4 h-4" />}
          {rankLabel(rank)}
        </span>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        <div
          className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center ${grade.bg} ${grade.text}`}
          title={`Investment Grade ${grade.grade}: ${t(grade.descKey, grade.descDefault)}`}
        >
          <span className="text-sm font-bold leading-none">{grade.grade}</span>
          <span className="text-[8px] font-semibold leading-none mt-0.5">{grade.label}</span>
        </div>
        <button
          onClick={onClose}
          className="w-7 h-7 rounded-full bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-neutral-500 transition-colors"
          aria-label={t('exploreCities:ui.suburbDetailPanel.close', 'Close')}
        >
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default SuburbDetailHeader;
