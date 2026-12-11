import React from 'react';
import { useTranslation } from 'react-i18next';
import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';
import { SEGMENT_COLOR } from './segmentColors';

/** Three plain answers: cash now, money borrowed, what borrowing costs. */
const SummaryCards: React.FC<{ model: FinancingModel; fmt: EurFormatter }> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const cards = [
    { key: 'upfront', label: t('financing.cards.upfront', { defaultValue: 'Money you need upfront' }), value: model.totals.upfrontCashRequired, color: SEGMENT_COLOR.ownMoney },
    { key: 'borrowed', label: t('financing.cards.borrowed', { defaultValue: 'Money borrowed from the bank' }), value: model.totals.financedPrincipal, color: SEGMENT_COLOR.principal },
    { key: 'cost', label: t('financing.cards.cost', { defaultValue: 'Extra cost of borrowing' }), value: model.totals.totalBorrowingCost, color: SEGMENT_COLOR.interest },
  ];
  return (
    <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {cards.map((c) => (
        <li key={c.key} className="rounded-2xl border border-neutral-200 bg-white/80 p-3.5 shadow-sm">
          <p className="flex items-center gap-2 text-sm text-neutral-700">
            <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: c.color }} />
            {c.label}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-neutral-900 break-words">{fmt.eur(c.value)}</p>
        </li>
      ))}
    </ul>
  );
};

export default SummaryCards;
