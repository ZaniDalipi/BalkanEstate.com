import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SoftIconName } from '@/src/shared/illustrations';
import type { AdvancedField, AdvancedValues } from '../../../domain/rentVsBuy';
import { AdvancedInput, SettingsGroup } from './AdvancedInput';

const isPercentage = (value: number) => value >= 0 && value <= 100;
const isPositive = (value: number) => value >= 0;

interface FieldDef {
  field: AdvancedField;
  /** Key under `calculators:rentVsBuy.advanced.` and `.tooltips.` */
  key: string;
  unit: '%' | '%/yr' | 'years';
  validate: (value: number) => boolean;
  wide?: boolean;
}

/** The assumption groups, in the order they are shown. */
const GROUPS: { icon: SoftIconName; title: string; fields: FieldDef[] }[] = [
  { icon: 'landmark', title: 'loanSettings', fields: [
    { field: 'downPaymentPercent', key: 'downPayment', unit: '%', validate: isPercentage },
    { field: 'interestRate', key: 'interestRate', unit: '%', validate: isPercentage },
    { field: 'loanTerm', key: 'loanTerm', unit: 'years', validate: isPositive, wide: true },
  ] },
  { icon: 'home', title: 'propertyCosts', fields: [
    { field: 'propertyTaxes', key: 'propertyTaxes', unit: '%/yr', validate: isPercentage },
    { field: 'homeInsurance', key: 'homeInsurance', unit: '%/yr', validate: isPercentage },
    { field: 'maintenance', key: 'maintenance', unit: '%/yr', validate: isPercentage, wide: true },
  ] },
  { icon: 'trendUp', title: 'marketAssumptions', fields: [
    { field: 'homeAppreciation', key: 'homeAppreciation', unit: '%/yr', validate: isPercentage },
    { field: 'rentIncrease', key: 'rentIncrease', unit: '%/yr', validate: isPercentage },
  ] },
  { icon: 'moneybag', title: 'transactionCosts', fields: [
    { field: 'closingCostsPercent', key: 'closingCosts', unit: '%', validate: isPercentage },
    { field: 'sellingCostsPercent', key: 'sellingCosts', unit: '%', validate: isPercentage },
  ] },
  { icon: 'chart', title: 'investment', fields: [
    { field: 'investmentReturnPercent', key: 'investmentReturn', unit: '%/yr', validate: isPercentage, wide: true },
  ] },
];

interface AdvancedSettingsProps {
  values: AdvancedValues;
  placeholders: AdvancedValues;
  onChange: (field: AdvancedField, value: string) => void;
}

/** The rent-vs-buy assumptions (loan, costs, market, investment), grouped. */
const AdvancedSettings: React.FC<AdvancedSettingsProps> = ({ values, placeholders, onChange }) => {
  const { t } = useTranslation(['calculators']);
  return (
    <div className="mt-4 space-y-5 pt-4 border-t border-neutral-200 animate-fade-in">
      {GROUPS.map(group => (
        <SettingsGroup key={group.title} icon={group.icon} title={t(`calculators:rentVsBuy.groups.${group.title}`)}>
          {group.fields.map(def => {
            const input = (
              <AdvancedInput
                key={def.field}
                label={t(`calculators:rentVsBuy.advanced.${def.key}`)}
                value={values[def.field]}
                onChange={value => onChange(def.field, value)}
                placeholder={placeholders[def.field]}
                unit={def.unit === 'years' ? t('calculators:mortgage.fields.yrs') : def.unit}
                validate={def.validate}
                tooltip={t(`calculators:rentVsBuy.tooltips.${def.key}`)}
                invalidValueText={t('calculators:common.invalidValue')}
              />
            );
            return def.wide ? <div key={def.field} className="sm:col-span-2">{input}</div> : input;
          })}
        </SettingsGroup>
      ))}
    </div>
  );
};

export default AdvancedSettings;
