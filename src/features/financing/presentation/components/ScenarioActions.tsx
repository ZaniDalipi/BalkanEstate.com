import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCcw, Save, FolderOpen, Copy, Link2 } from 'lucide-react';
import { useCopyText } from '@/src/shared/hooks/useCopyText';
import { paths } from '@/src/app/router/paths';
import { toShareParams, type ShareableScenario } from '../../domain/shareParams';
import { useSavedScenario } from '../hooks/useSavedScenario';
import { useSummaryText } from '../hooks/useSummaryText';
import type { FinancingModel } from '../hooks/useFinancingModel';
import type { EurFormatter } from '../hooks/useEurFormat';

interface Props {
  model: FinancingModel | null;
  fmt: EurFormatter;
  onReset: () => void;
  onLoad: (s: ShareableScenario) => void;
  onShared: () => void;
}

const btn = 'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-3.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-50 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';

/** Reset, save on this device, copy a summary or a link with non-sensitive values. */
const ScenarioActions: React.FC<Props> = ({ model, fmt, onReset, onLoad, onShared }) => {
  const { t } = useTranslation('calculators');
  const { saved, save } = useSavedScenario();
  const { copied, failed, copy } = useCopyText();
  const summary = useSummaryText(fmt);
  const [status, setStatus] = useState<string | null>(null);
  const scenario: ShareableScenario | null = model && {
    price: model.result.propertyPrice, downPct: model.result.downPaymentPct, years: model.input.months / 12, ratePct: model.input.annualRatePct,
  };
  const link = scenario ? `${window.location.origin}${paths.mortgageCalculator()}?${toShareParams(scenario).toString()}` : '';
  let message = status;
  if (copied === 'summary') message = t('financing.actions.summaryCopied', { defaultValue: 'Summary copied.' });
  if (copied === 'link') message = t('financing.actions.linkCopied', { defaultValue: 'Link copied. It contains only the price, own money, period and rate.' });
  if (failed) message = t('financing.actions.copyFailed', { defaultValue: 'Copying is not available in this browser. Select the text and copy it by hand.' });
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => { onReset(); setStatus(t('financing.actions.resetDone', { defaultValue: 'Calculator reset.' })); }}>
          <RotateCcw aria-hidden="true" className="h-4 w-4" />{t('financing.actions.reset', { defaultValue: 'Reset' })}
        </button>
        <button type="button" className={btn} disabled={!scenario} onClick={() => scenario && setStatus(save(scenario)
          ? t('financing.actions.saved', { defaultValue: 'Saved on this device.' })
          : t('financing.actions.saveFailed', { defaultValue: 'Could not save on this device.' }))}>
          <Save aria-hidden="true" className="h-4 w-4" />{t('financing.actions.save', { defaultValue: 'Save on this device' })}
        </button>
        {saved && (
          <button type="button" className={btn} onClick={() => { onLoad(saved); setStatus(t('financing.actions.loaded', { defaultValue: 'Saved assumptions loaded.' })); }}>
            <FolderOpen aria-hidden="true" className="h-4 w-4" />{t('financing.actions.load', { defaultValue: 'Load saved' })}
          </button>
        )}
        <button type="button" className={btn} disabled={!model} onClick={() => { if (model) { void copy('summary', summary(model)); onShared(); } }}>
          <Copy aria-hidden="true" className="h-4 w-4" />{t('financing.actions.copySummary', { defaultValue: 'Copy summary' })}
        </button>
        <button type="button" className={btn} disabled={!scenario} onClick={() => { void copy('link', link); onShared(); }}>
          <Link2 aria-hidden="true" className="h-4 w-4" />{t('financing.actions.copyLink', { defaultValue: 'Copy share link' })}
        </button>
      </div>
      <p role="status" className="min-h-[1.25rem] text-xs text-neutral-700">{message}</p>
    </div>
  );
};

export default ScenarioActions;
