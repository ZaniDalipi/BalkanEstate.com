import type React from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { autoFormatTime, completeTime } from '@/src/shared/utils/clockTime';
import { validateClockTime } from '@/src/shared/utils/validation';
import { useFieldCheckText } from './useFieldCheckText';

/**
 * Everything a 24-hour hh:mm text input needs: only digits that make a real
 * time can be typed, a half-typed time is finished on leaving the field, and
 * a problem shows at once (with `error`, the form's own reason, first).
 */
export function useClockTimeInput(value: string, onChange: (next: string) => void, error?: string) {
  const { t } = useTranslation('common');
  const checkText = useFieldCheckText();
  const [left, setLeft] = useState(false);
  const live = value.length === 5 || left ? checkText(validateClockTime(value)) : undefined;

  const inputProps = {
    type: 'text',
    inputMode: 'numeric' as const,
    autoComplete: 'off',
    maxLength: 5,
    placeholder: t('formats.time', { defaultValue: 'hh:mm' }),
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setLeft(false);
      onChange(autoFormatTime(e.target.value));
    },
    onBlur: () => {
      const done = completeTime(value);
      if (done !== value) onChange(done);
      setLeft(true);
    },
  };
  return { inputProps, error: error ?? live };
}
