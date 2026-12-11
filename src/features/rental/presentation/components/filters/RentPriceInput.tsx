import React from 'react';
import type { RentalFilterFields } from '../../hooks/useRentalFilterFields';
import { RENTAL_INPUT } from './RentalFilterField';

interface Props { f: RentalFilterFields; field: 'minPrice' | 'maxPrice'; placeholder: string; variant: 'compact' | 'full' }

const SYMBOL = {
  compact: 'absolute left-1.5 top-1/2 -translate-y-1/2 text-[11px] text-gray-400',
  full: 'absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400',
};

/** A rent bound with the currency symbol inside the box. */
const RentPriceInput: React.FC<Props> = ({ f, field, placeholder, variant }) => (
  <div className="relative">
    <span className={SYMBOL[variant]}>{f.currencySymbol}</span>
    <input
      type="number"
      placeholder={placeholder}
      value={f.filters[field] ?? ''}
      onChange={(e) => f.setNumber(field, e.target.value)}
      className={`${RENTAL_INPUT} ${variant === 'compact' ? 'pl-5' : 'pl-6'}`}
    />
  </div>
);

export default RentPriceInput;
