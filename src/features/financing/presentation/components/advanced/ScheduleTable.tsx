import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ScheduleRow } from '../../../domain/amortization';
import { paymentDate, type YearSummary } from '../../../domain/scheduleSummary';
import type { EurFormatter } from '../../hooks/useEurFormat';

interface Props {
  view: 'annual' | 'monthly';
  rows: ScheduleRow[];
  years: YearSummary[];
  start: { year: number; month: number } | null;
  fmt: EurFormatter;
}

const th = 'py-2 px-2 text-right font-semibold whitespace-nowrap';
const td = 'py-1.5 px-2 text-right tabular-nums whitespace-nowrap';

const ScheduleTable: React.FC<Props> = ({ view, rows, years, start, fmt }) => {
  const { t } = useTranslation('calculators');
  const date = (n: number) => {
    if (!start) return '';
    const d = paymentDate(start, n);
    return new Intl.DateTimeFormat(fmt.locale, { month: 'short', year: 'numeric' }).format(new Date(d.year, d.month - 1, 1));
  };
  const label = (k: string, d: string) => t(`financing.csv.${k}`, { defaultValue: d });
  return (
    <div className="max-h-96 overflow-auto rounded-2xl bg-white/55 ring-1 ring-inset ring-slate-900/[0.06]" tabIndex={0} role="region" aria-label={t('financing.schedule.title', { defaultValue: 'Repayment schedule' })}>
      <table className="w-full text-xs sm:text-sm">
        <thead className="sticky top-0 bg-white/90 text-neutral-600 backdrop-blur">
          {view === 'annual' ? (
            <tr>
              <th scope="col" className="py-2 px-2 text-left font-semibold">{t('financing.schedule.year', { defaultValue: 'Year' })}</th>
              <th scope="col" className={th}>{label('interest', 'Interest')}</th>
              <th scope="col" className={th}>{t('financing.schedule.principal', { defaultValue: 'Principal' })}</th>
              <th scope="col" className={th}>{label('fees', 'Fees')}</th>
              <th scope="col" className={th}>{label('totalPayment', 'Total payment')}</th>
              <th scope="col" className={th}>{label('closingBalance', 'Closing balance')}</th>
            </tr>
          ) : (
            <tr>
              <th scope="col" className="py-2 px-2 text-left font-semibold">#</th>
              {start && <th scope="col" className={th}>{label('date', 'Payment date')}</th>}
              <th scope="col" className={th}>{label('openingBalance', 'Opening balance')}</th>
              <th scope="col" className={th}>{label('interest', 'Interest')}</th>
              <th scope="col" className={th}>{label('scheduledPrincipal', 'Scheduled principal')}</th>
              <th scope="col" className={th}>{label('extraPrincipal', 'Extra principal')}</th>
              <th scope="col" className={th}>{label('fees', 'Fees')}</th>
              <th scope="col" className={th}>{label('totalPayment', 'Total payment')}</th>
              <th scope="col" className={th}>{label('closingBalance', 'Closing balance')}</th>
              <th scope="col" className={th}>{label('annualRatePct', 'Rate')}</th>
            </tr>
          )}
        </thead>
        <tbody>
          {view === 'annual'
            ? years.map((y) => (
              <tr key={y.year} className="border-t border-neutral-100">
                <th scope="row" className="py-1.5 px-2 text-left font-semibold">{y.year}</th>
                <td className={td}>{fmt.eur2(y.interest)}</td>
                <td className={td}>{fmt.eur2(y.principal)}</td>
                <td className={td}>{fmt.eur2(y.fees)}</td>
                <td className={td}>{fmt.eur2(y.totalPaid)}</td>
                <td className={td}>{fmt.eur2(y.closingBalance)}</td>
              </tr>
            ))
            : rows.map((r) => (
              <tr key={r.n} className="border-t border-neutral-100">
                <th scope="row" className="py-1.5 px-2 text-left font-semibold">{r.n}</th>
                {start && <td className={td}>{date(r.n)}</td>}
                <td className={td}>{fmt.eur2(r.openingBalance)}</td>
                <td className={td}>{fmt.eur2(r.interest)}</td>
                <td className={td}>{fmt.eur2(r.scheduledPrincipal)}</td>
                <td className={td}>{fmt.eur2(r.extraPrincipal)}</td>
                <td className={td}>{fmt.eur2(r.fees)}</td>
                <td className={td}>{fmt.eur2(r.totalPayment)}</td>
                <td className={td}>{fmt.eur2(r.closingBalance)}</td>
                <td className={td}>{fmt.pct(r.annualRatePct)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
};

export default ScheduleTable;
