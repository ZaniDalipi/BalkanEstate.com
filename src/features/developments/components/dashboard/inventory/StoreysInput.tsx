import React from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/src/shared/components/ui/Input';

interface StoreysInputProps {
  value: string;
  /** Error code from `parseStoreys` ('integer' | 'storeysRange'), shown translated under the field. */
  error: string | null;
  onChange: (value: string) => void;
  disabled?: boolean;
}

/**
 * How many storeys each new home has (a two-storey villa is 2); left empty, it is not saved.
 * No native min/max: the range is checked by `parseStoreys`, so the reason shows under the field.
 */
export const StoreysInput: React.FC<StoreysInputProps> = ({ value, error, onChange, disabled }) => {
  const { t } = useTranslation('developments');
  const errorText: Record<string, string> = {
    integer: t('inventory.edit.errors.integer', 'Enter a whole number'),
    storeysRange: t('inventory.edit.errors.storeysRange', 'Enter a whole number from 1 to 10'),
  };
  return (
    <div className="max-w-[12rem]">
      <Input
        label={t('inventory.edit.storeys', 'Storeys')}
        type="number"
        inputMode="numeric"
        placeholder="2"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        error={error ? errorText[error] ?? error : undefined}
        helperText={t('unit.storeysHint', 'Each new home, e.g. 2 for a two-storey villa')}
        disabled={disabled}
      />
    </div>
  );
};
