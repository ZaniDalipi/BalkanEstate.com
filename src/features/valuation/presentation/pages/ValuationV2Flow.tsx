import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/src/app/providers/AppContext';
import { useValuationFlow } from '../hooks/useValuationFlow';
import { useValuationAnalytics } from '../hooks/useValuationAnalytics';
import { ValuationWizard } from '../components/wizard/ValuationWizard';
import { ValuationResultV2 } from '../components/result/ValuationResultV2';
import { ResultSkeleton } from '../components/result/ResultSkeleton';
import { GLASS_CARD, PRIMARY_BUTTON } from '../components/styles';

interface Props {
  markets: string[];
  consentVersion: string;
  agentMatchingFor: (countryCode: string) => boolean;
}

/** Valuation V2: the wizard, or the valuation named in the URL. */
const ValuationV2Flow: React.FC<Props> = ({ markets, consentVersion, agentMatchingFor }) => {
  const { t, i18n } = useTranslation('valuation');
  const { state } = useAppContext();
  const flow = useValuationFlow(i18n.language.slice(0, 2));
  const track = useValuationAnalytics();
  const started = useRef(false);
  useEffect(() => {
    if (flow.id || started.current) return;
    started.current = true;
    track('valuation_started', {});
  }, [flow.id, track]);

  if (flow.creating || flow.recalculating || (flow.id && flow.query.isLoading)) return <ResultSkeleton />;

  if (flow.id && flow.query.isError) {
    return (
      <div className={`${GLASS_CARD} p-6 text-center`} role="alert">
        <p className="text-base font-semibold text-neutral-900">{t('v2.result.notFound', 'This valuation is not available.')}</p>
        <p className="mt-1 text-sm text-neutral-600">{t('v2.result.notFoundHelp', 'It may have been deleted, or it was made in another browser session without signing in.')}</p>
        <button type="button" className={`${PRIMARY_BUTTON} mt-4`} onClick={flow.startNew}>{t('v2.actions.new', 'New valuation')}</button>
      </div>
    );
  }

  if (flow.id && flow.query.data) {
    const v = flow.query.data;
    return (
      <ValuationResultV2 valuation={v} signedIn={!!state?.isAuthenticated} agentMatching={agentMatchingFor(v.countryCode)} consentVersion={consentVersion}
        recalculating={flow.recalculating} onRecalculate={flow.recalculate} onNew={flow.startNew} onDelete={() => void flow.remove()} onPrint={flow.print} />
    );
  }

  const err = flow.createError as { statusCode?: number; code?: string | null } | null;
  const submitError = err
    ? err.statusCode === 429 ? t('v2.errors.tooMany', 'You have made many valuations recently. Please try again later.')
      : err.code === 'INVALID_INPUT' ? t('v2.errors.invalid', 'Some details look wrong. Please check them and try again.')
        : t('v2.errors.generic', 'We could not calculate the estimate. Please try again.')
    : null;
  return <ValuationWizard markets={markets} submitting={flow.creating} submitError={submitError} onSubmit={flow.submit} />;
};

export default ValuationV2Flow;
