import React from 'react';
import { useTranslation } from 'react-i18next';
import type { BankOffer, OfferHighlights, OfferResult } from '../../../domain/offers';
import type { EurFormatter } from '../../hooks/useEurFormat';

interface Props {
  offers: BankOffer[];
  results: OfferResult[];
  highlights: OfferHighlights;
  fmt: EurFormatter;
}

/** Side by side, with objective tags written as text (never only colour). */
const OfferTable: React.FC<Props> = ({ offers, results, highlights, fmt }) => {
  const { t } = useTranslation('calculators');
  const name = (o: BankOffer, i: number) => o.bankName || t('financing.offers.offerN', { n: i + 1, defaultValue: 'Offer {{n}}' });
  const tag = (ids: string[], id: string, label: string) => (ids.includes(id) ? <span className="mt-1 block text-xs font-semibold text-primary">{label}</span> : null);
  const rows: Array<[string, (r: OfferResult, o: BankOffer) => React.ReactNode]> = [
    [t('financing.offers.initialPayment', { defaultValue: 'Initial monthly payment' }), (r) => <>{fmt.eur2(r.initialPayment)}{tag(highlights.lowestInitialPayment, r.id, t('financing.offers.lowestInitial', { defaultValue: 'Lowest initial payment' }))}</>],
    [t('financing.offers.afterFixed', { defaultValue: 'Estimated payment after the fixed period' }), (r) => (r.paymentAfterFixed === null ? '—' : fmt.eur2(r.paymentAfterFixed))],
    [t('financing.offers.increase', { defaultValue: 'Potential payment increase' }), (r) => fmt.eur2(r.potentialIncrease)],
    [t('financing.offers.fixedPeriod', { defaultValue: 'Fixed interest period' }), (r, o) => <>{t('financing.term.nYears', { count: Math.min(o.fixedYears || o.years, o.years), defaultValue: '{{count}} years' })}{tag(highlights.longestFixedPeriod, r.id, t('financing.offers.longestFixed', { defaultValue: 'Longest fixed period' }))}</>],
    [t('financing.offers.upfront', { defaultValue: 'Required upfront payment' }), (r) => fmt.eur(r.upfrontPayment)],
    [t('financing.breakdown.interest', { defaultValue: 'Total interest' }), (r) => fmt.eur(r.totalInterest)],
    [t('financing.offers.borrowingCost', { defaultValue: 'Total estimated borrowing cost' }), (r) => <>{fmt.eur(r.totalBorrowingCost)}{tag(highlights.lowestTotalCost, r.id, t('financing.offers.lowestCost', { defaultValue: 'Lowest estimated total cost' }))}</>],
    [t('financing.breakdown.total', { defaultValue: 'Total purchase cost with financing' }), (r) => (r.totalPurchaseCost === null ? '—' : fmt.eur(r.totalPurchaseCost))],
    [t('financing.offers.aprcStated', { defaultValue: 'APRC stated by the bank' }), (_r, o) => (o.aprcPct === null ? '—' : fmt.pct(o.aprcPct))],
    [t('financing.offers.earlyTerms', { defaultValue: 'Early repayment conditions' }), (_r, o) => o.earlyRepaymentTerms || '—'],
  ];
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t('financing.offers.title', { defaultValue: 'Compare bank offers' })}>
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="text-xs text-neutral-600">
            <th scope="col"><span className="sr-only">{t('financing.offers.metric', { defaultValue: 'Figure' })}</span></th>
            {offers.map((o, i) => <th key={o.id} scope="col" className="py-2 px-2 text-right font-semibold text-neutral-900">{name(o, i)}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, cell]) => (
            <tr key={label} className="border-t border-neutral-200 align-top">
              <th scope="row" className="py-2 pr-2 text-left font-normal text-neutral-700">{label}</th>
              {results.map((r, i) => <td key={r.id} className="py-2 px-2 text-right font-semibold tabular-nums text-neutral-900">{cell(r, offers[i])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default OfferTable;
