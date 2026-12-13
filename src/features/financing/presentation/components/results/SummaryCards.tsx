import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import type { FinancingModel } from '../../hooks/useFinancingModel';
import type { EurFormatter } from '../../hooks/useEurFormat';
import { SEGMENT_COLOR } from './segmentColors';
import { GLASS_CARD, ICON_TILE } from '../glassStyles';

/**
 * Three plain answers: cash now, money borrowed, what borrowing costs.
 * Rows in a narrow column, three cards side by side when there is room.
 */
const SummaryCards: React.FC<{ model: FinancingModel; fmt: EurFormatter }> = ({ model, fmt }) => {
  const { t } = useTranslation('calculators');
  const cards: Array<{ key: string; icon: SoftIconName; label: string; value: number; color: string }> = [
    { key: 'upfront', icon: 'moneybag', label: t('financing.cards.upfront', { defaultValue: 'Money you need upfront' }), value: model.totals.upfrontCashRequired, color: SEGMENT_COLOR.ownMoney },
    { key: 'borrowed', icon: 'landmark', label: t('financing.cards.borrowed', { defaultValue: 'Money borrowed from the bank' }), value: model.totals.financedPrincipal, color: SEGMENT_COLOR.principal },
    { key: 'cost', icon: 'tag', label: t('financing.cards.cost', { defaultValue: 'Extra cost of borrowing' }), value: model.totals.totalBorrowingCost, color: SEGMENT_COLOR.interest },
  ];
  return (
    <ul className="grid grid-cols-1 gap-2.5 @2xl:grid-cols-3">
      {cards.map((c) => (
        <li key={c.key} className={`${GLASS_CARD} relative flex items-center gap-3 overflow-hidden p-3.5 @2xl:flex-col @2xl:items-start @2xl:gap-2`}>
          <span aria-hidden="true" className="absolute inset-y-3 left-0 w-1 rounded-r-full" style={{ backgroundColor: c.color }} />
          <span aria-hidden="true" className={`${ICON_TILE} h-11 w-11`}><SoftIcon name={c.icon} className="h-7 w-7" /></span>
          <p className="min-w-0 flex-1 text-sm font-medium leading-snug text-neutral-700">{c.label}</p>
          <p className="whitespace-nowrap text-xl font-bold tabular-nums text-neutral-900">{fmt.eur(c.value)}</p>
        </li>
      ))}
    </ul>
  );
};

export default SummaryCards;
