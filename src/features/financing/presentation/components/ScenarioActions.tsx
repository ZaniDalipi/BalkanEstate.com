import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { GLASS_BUTTON } from './glassStyles';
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

const btn = `${GLASS_BUTTON} w-full @xl:w-auto`;
const ico = 'h-6 w-6';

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
      <div className="grid grid-cols-2 gap-2 @xl:flex @xl:flex-wrap">
        <button type="button" className={btn} onClick={() => { onReset(); setStatus(t('financing.actions.resetDone', { defaultValue: 'Calculator reset.' })); }}>
          <SoftIcon name="refresh" className={ico} />{t('financing.actions.reset', { defaultValue: 'Reset' })}
        </button>
        <button type="button" className={btn} disabled={!scenario} onClick={() => scenario && setStatus(save(scenario)
          ? t('financing.actions.saved', { defaultValue: 'Saved on this device.' })
          : t('financing.actions.saveFailed', { defaultValue: 'Could not save on this device.' }))}>
          <SoftIcon name="save" className={ico} />{t('financing.actions.save', { defaultValue: 'Save on this device' })}
        </button>
        {saved && (
          <button type="button" className={btn} onClick={() => { onLoad(saved); setStatus(t('financing.actions.loaded', { defaultValue: 'Saved assumptions loaded.' })); }}>
            <SoftIcon name="download" className={ico} />{t('financing.actions.load', { defaultValue: 'Load saved' })}
          </button>
        )}
        <button type="button" className={btn} disabled={!model} onClick={() => { if (model) { void copy('summary', summary(model)); onShared(); } }}>
          <SoftIcon name="clipboard" className={ico} />{t('financing.actions.copySummary', { defaultValue: 'Copy summary' })}
        </button>
        <button type="button" className={btn} disabled={!scenario} onClick={() => { void copy('link', link); onShared(); }}>
          <SoftIcon name="link" className={ico} />{t('financing.actions.copyLink', { defaultValue: 'Copy share link' })}
        </button>
      </div>
      <p role="status" className="min-h-[1.25rem] text-xs text-neutral-700">{message}</p>
    </div>
  );
};

export default ScenarioActions;
