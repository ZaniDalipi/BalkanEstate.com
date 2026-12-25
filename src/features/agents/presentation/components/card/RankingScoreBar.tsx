import React from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_SCORE } from '../../../domain/agentScoring';

interface Props { performanceScore: number; progressAnimated: boolean; isHovered: boolean }

/** The ranking score out of the maximum, as a bar that fills once the card is revealed. */
export const RankingScoreBar: React.FC<Props> = ({ performanceScore, progressAnimated, isHovered }) => {
  const { t } = useTranslation(['agents', 'common']);
  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
          {t('agents:scoring.panelTitle', 'Ranking Score')}
        </span>
        <span className="text-xs font-bold text-blue-600">
          {performanceScore} / {MAX_SCORE} pts
        </span>
      </div>
      <div
        className="h-1.5 rounded-full bg-gray-100 shadow-[inset_1px_1px_2px_rgba(0,0,0,0.06)] overflow-hidden"
        role="progressbar"
        aria-valuenow={performanceScore}
        aria-valuemin={0}
        aria-valuemax={MAX_SCORE}
        aria-label={`Ranking score: ${performanceScore} out of ${MAX_SCORE} points`}
      >
        <div
          className="h-full bg-primary rounded-full transition-all duration-1000 ease-out"
          style={{
            width: progressAnimated ? `${(performanceScore / MAX_SCORE) * 100}%` : '0%',
            boxShadow: isHovered ? '0 0 8px rgba(59, 130, 246, 0.4)' : 'none',
          }}
        />
      </div>
    </div>
  );
};
