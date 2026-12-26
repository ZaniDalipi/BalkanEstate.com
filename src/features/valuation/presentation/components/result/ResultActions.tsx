import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { useValuationAlert } from '../../hooks/useValuationV2';
import { GLASS_BUTTON } from '../styles';

interface Props {
  valuationId: string;
  signedIn: boolean;
  recalculating: boolean;
  onRecalculate: () => void;
  onNew: () => void;
  onDelete: () => void;
  /** False when this browser cannot print. */
  onPrint: () => boolean;
}

export const ResultActions: React.FC<Props> = ({ valuationId, signedIn, recalculating, onRecalculate, onNew, onDelete, onPrint }) => {
  const { t } = useTranslation('valuation');
  const alert = useValuationAlert(valuationId);
  const [cannotPrint, setCannotPrint] = useState(false);
  return (
    <section className="space-y-3 print:hidden" aria-label={t('v2.actions.label', 'Actions')}>
      <div className="grid grid-cols-2 gap-2 xl:grid-cols-4">
        <button type="button" className={`${GLASS_BUTTON} py-2 text-center leading-tight`} onClick={() => setCannotPrint(!onPrint())} aria-describedby="v2-pdf-hint"><SoftIcon name="download" className="h-5 w-5 shrink-0" />{t('v2.actions.pdf', 'Download PDF')}</button>
        <button type="button" className={`${GLASS_BUTTON} py-2 text-center leading-tight`} onClick={onRecalculate} disabled={recalculating} aria-busy={recalculating}>
          <SoftIcon name="refresh" className="h-5 w-5 shrink-0" />{t('v2.actions.recalculate', 'Recalculate')}
        </button>
        <button type="button" className={`${GLASS_BUTTON} py-2 text-center leading-tight`} onClick={onNew}><SoftIcon name="plus" className="h-5 w-5 shrink-0" />{t('v2.actions.new', 'New valuation')}</button>
        <button type="button" className={`${GLASS_BUTTON} py-2 text-center leading-tight`} onClick={onDelete}><SoftIcon name="trash" className="h-5 w-5 shrink-0" />{t('v2.actions.delete', 'Delete')}</button>
      </div>
      {cannotPrint
        ? <p id="v2-pdf-hint" role="alert" className="text-sm text-red-600">{t('v2.actions.pdfError', 'This browser cannot save a PDF. Open this page in Safari or Chrome and try again.')}</p>
        : <p id="v2-pdf-hint" className="text-xs text-neutral-600">{t('v2.actions.pdfHint', 'Download PDF opens the print window, where you can save the report as a PDF or print it.')}</p>}
      {signedIn ? (
        <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
          <span>{t('v2.actions.saved', 'Saved to your account.')}</span>
          <button type="button" className="min-h-[44px] font-semibold text-primary underline-offset-2 hover:underline disabled:opacity-60"
            disabled={alert.isPending || alert.isSuccess} onClick={() => alert.mutate('value_update')}>
            {alert.isSuccess ? t('v2.actions.notifyOn', 'We will notify you when the estimate changes') : t('v2.actions.notify', 'Notify me when the estimate changes')}
          </button>
          {alert.isError && <span role="alert" className="text-red-600">{t('v2.actions.notifyError', 'Could not turn on notifications.')}</span>}
        </div>
      ) : (
        <p className="text-sm text-neutral-600">{t('v2.actions.signInToSave', 'Sign in to keep this valuation in your account and get notified when it changes.')}</p>
      )}
    </section>
  );
};
