import React from 'react';
import { useTranslation } from 'react-i18next';
import type { DownPaymentBasis } from '../../../domain/validation';

/** % / € switch for the own-money field. */
const BasisToggle: React.FC<{ basis: DownPaymentBasis; onChange: (b: DownPaymentBasis) => void }> = ({ basis, onChange }) => {
  const { t } = useTranslation('calculators');
  const options: Array<{ value: DownPaymentBasis; label: string; name: string }> = [
    { value: 'percent', label: '%', name: t('financing.down.asPercent', { defaultValue: 'Enter as a percentage' }) },
    { value: 'amount', label: '€', name: t('financing.down.asAmount', { defaultValue: 'Enter as an amount in euros' }) },
  ];
  return (
    <div role="group" aria-label={t('financing.down.unit', { defaultValue: 'Unit for your own money' })} className="mt-7 flex rounded-full bg-neutral-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={basis === o.value}
          aria-label={o.name}
          onClick={() => onChange(o.value)}
          className={`min-h-[44px] min-w-[44px] rounded-full text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
            basis === o.value ? 'bg-white text-primary shadow-sm' : 'text-neutral-700'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
};

export default BasisToggle;
