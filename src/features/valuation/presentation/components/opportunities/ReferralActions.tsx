import React from 'react';
import { useTranslation } from 'react-i18next';
import { splitActions } from '../../../domain/referralActions';
import { ACTION_LABELS } from './statusLabels';

interface Props { actions: string[]; busy: boolean; onPick: (action: string) => void }

const BASE = 'min-h-[44px] rounded-xl px-4 text-sm font-semibold transition-colors motion-reduce:transition-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-60';

/** The next step as the main button; rarer steps under "More steps". */
export const ReferralActions: React.FC<Props> = ({ actions, busy, onPick }) => {
  const { t } = useTranslation('valuation');
  const { primary, secondary, more } = splitActions(actions);
  const label = (a: string) => t(`v2.opportunities.actions.${a}`, ACTION_LABELS[a] ?? a);
  return (
    <div className="mt-4 flex flex-wrap items-start gap-2">
      {primary && (
        <button type="button" disabled={busy} onClick={() => onPick(primary)} className={`${BASE} bg-primary text-white shadow-[0_6px_16px_rgba(37,99,235,0.25)] hover:bg-primary/90`}>
          {label(primary)}
        </button>
      )}
      {secondary.map((a) => (
        <button key={a} type="button" disabled={busy} onClick={() => onPick(a)} className={`${BASE} bg-white text-neutral-800 ring-1 ring-slate-900/10 hover:bg-slate-50`}>{label(a)}</button>
      ))}
      {more.length > 0 && (
        <details className="group relative">
          <summary className={`${BASE} flex cursor-pointer list-none items-center gap-1.5 bg-white text-neutral-700 ring-1 ring-slate-900/10 hover:bg-slate-50 [&::-webkit-details-marker]:hidden`}>
            {t('v2.opportunities.more', 'More steps')}
            <svg aria-hidden viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"><path d="M5.2 7.2a.75.75 0 011.06 0L10 10.94l3.74-3.74a.75.75 0 111.06 1.06l-4.27 4.27a.75.75 0 01-1.06 0L5.2 8.26a.75.75 0 010-1.06z" /></svg>
          </summary>
          <div className="mt-2 flex flex-wrap gap-2">
            {more.map((a) => (
              <button key={a} type="button" disabled={busy} onClick={() => onPick(a)}
                className={`${BASE} ${a === 'LOST' || a === 'DISPUTED' ? 'text-red-700 ring-red-200 hover:bg-red-50' : 'text-neutral-800 ring-slate-900/10 hover:bg-slate-50'} bg-white ring-1`}>
                {label(a)}
              </button>
            ))}
          </div>
        </details>
      )}
    </div>
  );
};
