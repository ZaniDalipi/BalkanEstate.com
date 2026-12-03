import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MORTGAGE_COUNTRIES as COUNTRIES } from '../../domain/mortgageProfiles';

/** Prices offered as one-tap shortcuts, in euros. */
const QUICK_PRICES = [50000, 100000, 150000, 200000, 300000, 500000];

interface MortgagePriceFormProps {
  country: string;
  propertyPrice: number;
  priceError?: string;
  onCountryChange: (country: string) => void;
  onPriceChange: (price: number) => void;
  onSubmit: (e: React.FormEvent) => void;
}

/** Market and price, the two things the calculator needs before it opens. */
const MortgagePriceForm: React.FC<MortgagePriceFormProps> = ({
  country, propertyPrice, priceError, onCountryChange, onPriceChange, onSubmit,
}) => {
  const { t } = useTranslation(['calculators']);
  const [priceFocused, setPriceFocused] = useState(false); // blank the field only while editing
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Country Selection */}
      <div>
        <label className="block text-sm font-semibold text-neutral-700 mb-2">
          {t('calculators:mortgage.fields.country', 'Country')}
        </label>
        <select
          value={country}
          onChange={(e) => onCountryChange(e.target.value)}
          className="w-full px-4 py-3 bg-neutral-50 border border-neutral-200 rounded-xl text-neutral-800 font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Property Price — always in EUR */}
      <div>
        <label htmlFor="mortgage-price" className="block text-sm font-semibold text-neutral-700 mb-2">
          {t('calculators:mortgage.fields.propertyPrice')}
        </label>
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500 font-medium">
            €
          </span>
          <input
            id="mortgage-price"
            type="number"
            value={priceFocused && propertyPrice === 0 ? '' : propertyPrice}
            onChange={(e) => onPriceChange(e.target.valueAsNumber)}
            onFocus={(e) => { setPriceFocused(true); e.target.select(); }}
            onBlur={() => setPriceFocused(false)}
            placeholder="100000"
            aria-invalid={!!priceError}
            aria-describedby={priceError ? 'mortgage-price-error' : undefined}
            className={`w-full pl-9 pr-4 py-3 bg-neutral-50 border rounded-xl text-neutral-800 font-medium focus:outline-none focus:ring-2 transition-colors ${
              priceError
                ? 'border-red-300 focus:ring-red-200 focus:border-red-400'
                : 'border-neutral-200 focus:ring-primary/20 focus:border-primary'
            }`}
            min="0"
            step="1000"
            required
          />
        </div>
        {priceError && (
          <p id="mortgage-price-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600">
            {priceError}
          </p>
        )}
      </div>

      {/* Quick Price Buttons */}
      <div>
        <p className="text-xs text-neutral-500 mb-2">{t('calculators:mortgage.fields.quickSelect', 'Quick select:')}</p>
        <div className="flex flex-wrap gap-2">
          {QUICK_PRICES.map((price) => (
            <button
              key={price}
              type="button"
              onClick={() => onPriceChange(price)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
                propertyPrice === price
                  ? 'bg-primary text-white'
                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
              }`}
            >
              {price.toLocaleString()}
            </button>
          ))}
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-3 bg-primary text-white font-bold rounded-xl hover:bg-primary-dark transition-colors shadow-lg shadow-primary/25"
      >
        {t('calculators:common.calculate')}
      </button>
    </form>
  );
};

export default MortgagePriceForm;
