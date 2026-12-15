import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Insight } from '../../../domain/viewStats';
import InsightCard from '../cards/InsightCard';

interface InsightsSectionProps {
  insights: Insight[];
  onNavigateToProperty: (id: string) => void;
}

const InsightsSection: React.FC<InsightsSectionProps> = ({ insights, onNavigateToProperty }) => {
  const { t } = useTranslation(['analytics']);
  return (
    <div className="mb-6">
      <h2 className="text-sm font-bold text-neutral-900 mb-3 flex items-center gap-2">
        <SoftIcon name="lightbulb" className="h-5 w-5" />
        {t('analytics:insights.title')}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {insights.slice(0, 3).map((insight, i) => (
          <InsightCard key={i} insight={insight} onAction={onNavigateToProperty} />
        ))}
      </div>
    </div>
  );
};

export default InsightsSection;
