import React from 'react';
import { useTranslation } from 'react-i18next';
import type { EurFormatter } from '../../hooks/useEurFormat';

/** Two horizontal bars comparing payments; the amounts are written beside them. */
const PaymentBars: React.FC<{ before: number; after: number; fmt: EurFormatter }> = ({ before, after, fmt }) => {
  const { t } = useTranslation('calculators');
  const max = Math.max(before, after, 1);
  const rows = [
    { key: 'before', label: t('financing.stress.barNow', { defaultValue: 'Now' }), value: before, cls: 'bg-primary' },
    { key: 'after', label: t('financing.stress.barSimulated', { defaultValue: 'Simulated' }), value: after, cls: 'bg-amber-500' },
  ];
  return (
    <div className="space-y-1.5" aria-hidden="true">
      {rows.map((r) => (
        <div key={r.key} className="flex items-center gap-2 text-xs">
          <span className="w-20 flex-shrink-0 text-neutral-700">{r.label}</span>
          <span className="h-3 flex-1 rounded-full bg-neutral-100">
            <span className={`block h-3 rounded-full ${r.cls}`} style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="w-24 flex-shrink-0 text-right font-semibold tabular-nums text-neutral-900">{fmt.eur2(r.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default PaymentBars;
