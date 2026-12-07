import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { autoFormatDate } from '@/src/shared/utils/dmyDate';
import { validateDmyDate } from '@/src/shared/utils/validation';
import { useFieldCheckText } from './useFieldCheckText';

/**
 * Everything a dd/mm/yyyy text input needs: only digits that can still make a
 * real date can be typed, and once the date is complete (or the field is
 * left) it is checked at once — real, and within `min`–`max` when given. The
 * form's own reason (`error`) comes first.
 */
export function useDmyDateInput(
  value: string,
  onChange: (next: string) => void,
  { error, min, max }: { error?: string; min?: Date; max?: Date } = {},
) {
  const { t } = useTranslation('common');
  const checkText = useFieldCheckText();
  const [left, setLeft] = useState(false);
  const live = value.length === 10 || left ? checkText(validateDmyDate(value, { min, max })) : undefined;

  const inputProps = {
    type: 'text',
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    maxLength: 10,
    placeholder: t('formats.date', { defaultValue: 'dd/mm/yyyy' }),
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setLeft(false);
      onChange(autoFormatDate(e.target.value));
    },
    onBlur: () => setLeft(true),
  };
  return { inputProps, error: error ?? live };
}
