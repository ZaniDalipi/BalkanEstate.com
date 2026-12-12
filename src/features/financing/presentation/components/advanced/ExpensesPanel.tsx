import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import ExpenseRow from './ExpenseRow';
import Figure, { Note } from './Figure';
import { expensesFromForm } from '../../../domain/advancedForms';
import type { PanelProps } from './panelTypes';

/** "What other costs should I consider?" Nothing is added unless the user enables it. */
const ExpensesPanel: React.FC<PanelProps> = ({ model, fmt, advanced }) => {
  const { t } = useTranslation('calculators');
  const { errors } = useMemo(() => expensesFromForm(advanced.expenses), [advanced.expenses]);
  const { totals, expenses } = model;
  return (
    <div className="space-y-3">
      <Note>{t('financing.expenses.intro', { defaultValue: 'Taxes, VAT and commissions depend on the country and the transaction, so nothing is added automatically. Enable the costs that apply to you and enter the amounts from your notary, agent or bank.' })}</Note>
      <label className="flex min-h-[44px] items-center gap-3 text-sm font-medium text-neutral-900">
        <input
          type="checkbox"
          className="h-5 w-5 rounded border-neutral-400 text-primary"
          checked={advanced.vatIncluded}
          onChange={(e) => advanced.setVatIncluded(e.target.checked)}
        />
        {t('financing.expenses.vatIncluded', { defaultValue: 'VAT is already included in the property price' })}
      </label>
      <ul className="divide-y divide-neutral-100">
        {advanced.expenses.map((row) => (
          <ExpenseRow
            key={row.id}
            row={row}
            error={errors[row.id]}
            disabledReason={row.id === 'vat' && advanced.vatIncluded
              ? t('financing.expenses.vatSkipped', { defaultValue: 'Not added: VAT is included in the price.' })
              : undefined}
            onChange={(next) => advanced.setExpenses(advanced.expenses.map((r) => (r.id === next.id ? next : r)))}
          />
        ))}
      </ul>
      {expenses.any && (
        <dl className="divide-y divide-neutral-100 rounded-2xl bg-white/55 ring-1 ring-inset ring-slate-900/[0.06] px-3">
          <Figure label={t('financing.expenses.upfrontCash', { defaultValue: 'Total cash needed upfront' })} value={fmt.eur(totals.upfrontCashRequired)} strong />
          <Figure label={t('financing.expenses.monthlyHousing', { defaultValue: 'Monthly payment with recurring costs' })} value={fmt.eur2(totals.monthlyHousingPayment)} />
          <Figure label={t('financing.expenses.borrowingCost', { defaultValue: 'Total cost of borrowing (interest and loan fees)' })} value={fmt.eur(totals.totalBorrowingCost)} />
          <Figure label={t('financing.expenses.totalWith', { defaultValue: 'Total purchase cost with financing and expenses' })} value={fmt.eur(totals.totalPurchaseCostWithExpenses)} strong />
        </dl>
      )}
      <p className="text-xs text-neutral-700">{t('financing.expenses.percentBase', { defaultValue: 'Percentages of bank fees and life insurance refer to the loan; all others refer to the property price. Living costs are not part of the purchase cost.' })}</p>
    </div>
  );
};

export default ExpensesPanel;
