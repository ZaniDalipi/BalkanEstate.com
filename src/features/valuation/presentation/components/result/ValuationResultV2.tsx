import React from 'react';
import type { ValuationV2 } from '../../../domain/valuationV2Types';
import { isNoEstimate } from '../../../domain/resultPresentation';
import { useValuationTrend } from '../../hooks/useValuationV2';
import { AgentRecommendationsSection } from '../agents/AgentRecommendationsSection';
import { ValuationReport } from '../report/ValuationReport';
import { ComparablesSection } from './ComparablesSection';
import { Disclaimer } from './Disclaimer';
import { EvidenceSummary } from './EvidenceSummary';
import { FactorsPanel } from './FactorsPanel';
import { FeedbackPanel } from './FeedbackPanel';
import { NoEstimateCard } from './NoEstimateCard';
import { ResultActions } from './ResultActions';
import { ResultHero } from './ResultHero';
import { TrendChart } from './TrendChart';

interface Props {
  valuation: ValuationV2;
  signedIn: boolean;
  agentMatching: boolean;
  consentVersion: string;
  recalculating: boolean;
  onRecalculate: () => void;
  onNew: () => void;
  onDelete: () => void;
  onPrint: () => boolean;
}

export const ValuationResultV2: React.FC<Props> = ({ valuation: v, signedIn, agentMatching, consentVersion, ...actions }) => {
  const none = isNoEstimate(v.status);
  const trend = useValuationTrend(v.id, !none);
  return (
    <div className="space-y-4">
      {none ? <NoEstimateCard valuation={v} /> : <ResultHero valuation={v} />}
      {none && agentMatching && <AgentRecommendationsSection valuation={v} consentVersion={consentVersion} />}
      {!none && <EvidenceSummary valuation={v} />}
      {!none && <FactorsPanel valuation={v} />}
      {none && v.missingInformation.length > 0 && <FactorsPanel valuation={v} />}
      <ComparablesSection valuation={v} />
      {trend.data && <TrendChart series={trend.data} />}
      {!none && agentMatching && <AgentRecommendationsSection valuation={v} consentVersion={consentVersion} />}
      {!none && <FeedbackPanel valuationId={v.id} />}
      <ResultActions valuationId={v.id} signedIn={signedIn} {...actions} />
      <Disclaimer />
      <ValuationReport valuation={v} trend={trend.data} />
    </div>
  );
};
