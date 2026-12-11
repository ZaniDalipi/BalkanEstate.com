import React from 'react';
import { useTranslation } from 'react-i18next';
import NumberField from './NumberField';
import type { FieldError } from '../../../domain/validation';
import type { PriceSource } from '../../../domain/priceSource';
import type { EurFormatter } from '../../hooks/useEurFormat';

interface PriceFieldProps {
  value: string;
  onChange: (v: string) => void;
  error?: FieldError;
  source: PriceSource;
  fmt: EurFormatter;
}

const PriceField: React.FC<PriceFieldProps> = ({ value, onChange, error, source, fmt }) => {
  const { t } = useTranslation('calculators');
  let hint: string;
  if (source.kind === 'listing') {
    hint = t('financing.price.fromListing', { defaultValue: 'Taken from the listing. Changing it here does not change the listing.' });
  } else if (source.reason === 'nonEur') {
    hint = t('financing.price.nonEur', { defaultValue: 'This listing is not priced in euros. Enter the expected property price in euros.' });
  } else if (source.reason === 'none') {
    hint = t('financing.price.enter', { defaultValue: 'Enter the expected property price.' });
  } else {
    hint = t('financing.price.negotiable', { defaultValue: 'The price is negotiable or on request. Enter the expected property price.' });
  }
  return (
    <NumberField
      label={t('financing.price.label', { defaultValue: 'Property price' })}
      hint={hint}
      value={value}
      onChange={onChange}
      error={error}
      suffix="€"
      placeholder="132.000"
      icon="home"
      display={fmt.groupedInput}
    />
  );
};

export default PriceField;
