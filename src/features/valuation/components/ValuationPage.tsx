import React, { Suspense, lazy, useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Footer from '@/components/shared/Footer';
import { useAppContext } from '@/context/AppContext';
import MarketReferencePanel from './MarketReferencePanel';
import LegacyValuationSection from './LegacyValuationSection';
import { useValuationConfig } from '../presentation/hooks/useValuationConfig';
import { ValuationSeo } from '../presentation/components/page/ValuationSeo';
import { GlassBackdrop } from '../presentation/components/page/GlassBackdrop';
import { ValuationHero } from '../presentation/components/page/ValuationHero';
import { ValuationInfoSections } from '../presentation/components/page/ValuationInfoSections';
import { ResultSkeleton } from '../presentation/components/result/ResultSkeleton';

const ValuationV2Flow = lazy(() => import('../presentation/pages/ValuationV2Flow'));

/**
 * /valuation. Markets switched to V2 get the evidence-based wizard; all others
 * keep V1 unchanged, so turning V2 off is the rollback.
 */
const ValuationPage: React.FC = () => {
  const { t } = useTranslation('valuation');
  const { state } = useAppContext();
  const [classic, setClassic] = useState(false);
  const config = useValuationConfig();
  const [params] = useSearchParams();
  const [legacyResult, setLegacyResult] = useState(false);
  const onShowingResult = useCallback((showing: boolean) => setLegacyResult(showing), []);
  const v2 = config.v2Available && !classic;
  const partial = config.v2Available && config.enabledMarkets.length < 10;
  const showingResult = v2 ? !!params.get('id') : legacyResult;

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-gradient-to-b from-sky-50 via-white to-indigo-50/60">
      <ValuationSeo />
      <ValuationHero showTrust={!showingResult} />
      <div className="relative isolate mx-auto -mt-6 w-full max-w-2xl px-3 py-6 sm:px-6 sm:py-12">
        <GlassBackdrop />
        {config.isLoading ? <ResultSkeleton /> : v2 ? (
          <Suspense fallback={<ResultSkeleton />}>
            <ValuationV2Flow markets={config.enabledMarkets} consentVersion={config.consentVersion}
              agentMatchingFor={(code) => !!config.flagsFor(code)?.agentMatching} />
          </Suspense>
        ) : (
          <LegacyValuationSection isAuthenticated={!!state?.isAuthenticated} onShowingResult={onShowingResult} />
        )}
        {partial && !showingResult && (
          <button type="button" onClick={() => setClassic((c) => !c)} className="mt-4 min-h-[44px] w-full text-center text-sm font-semibold text-primary underline-offset-2 hover:underline print:hidden">
            {classic ? t('v2.marketing.useNew', 'Back to the new estimate') : t('v2.marketing.useClassic', 'Property in another country? Use the classic estimate')}
          </button>
        )}
        {!showingResult && (
          <>
            <div className="mt-10 print:hidden"><MarketReferencePanel /></div>
            <ValuationInfoSections />
          </>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default ValuationPage;
