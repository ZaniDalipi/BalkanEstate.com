import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { deleteValuationV2 } from '../../data/valuationV2Api';
import { forgetOwnerToken } from '../../data/ownerTokens';
import { reportFileName } from '../../domain/valuationAnswers';
import { printAs } from '../printAs';
import { toRequestBody, type WizardDraft } from '../../domain/wizard';
import type { ValuationV2 } from '../../domain/valuationV2Types';
import { useCreateValuationV2, useRecalculateValuationV2, useValuationV2 } from './useValuationV2';
import { useValuationAnalytics } from './useValuationAnalytics';

const show = (id: string | null) => navigate(id ? `${paths.valuation()}?id=${encodeURIComponent(id)}` : paths.valuation(), { inPage: true });

/** The V2 flow: which valuation is shown (from the URL), and the actions on it. */
export function useValuationFlow(language: string) {
  const { t } = useTranslation('valuation');
  const [params] = useSearchParams();
  const id = params.get('id');
  const query = useValuationV2(id);
  const create = useCreateValuationV2();
  const recalc = useRecalculateValuationV2();
  const track = useValuationAnalytics();

  const completed = (v: ValuationV2) => {
    track(v.status === 'INSUFFICIENT_DATA' ? 'valuation_insufficient_data' : 'valuation_completed', {
      countryCode: v.countryCode, propertyType: v.subjectType, status: v.status, quality: v.evidence.quality, count: v.evidence.independentCount,
    });
    show(v.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return {
    id,
    query,
    creating: create.isPending,
    createError: create.error,
    submit: (draft: WizardDraft) => {
      track('valuation_submitted', { countryCode: draft.countryCode, propertyType: draft.propertyType ?? '' });
      create.mutate(toRequestBody(draft, language), { onSuccess: completed });
    },
    recalculating: recalc.isPending,
    recalculate: () => {
      if (!id) return;
      track('valuation_recalculated', {});
      recalc.mutate(id, { onSuccess: completed });
    },
    startNew: () => show(null),
    remove: async () => {
      if (!id) return;
      try { await deleteValuationV2(id); } finally { forgetOwnerToken(id); show(null); }
    },
    print: () => {
      if (!query.data || !printAs(reportFileName(t('v2.report.title', 'Property valuation report'), query.data))) return false;
      track('valuation_report_downloaded', {});
      return true;
    },
  };
}
