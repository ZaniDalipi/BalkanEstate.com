import React from 'react';
import { useTranslation } from 'react-i18next';
import { autoFormatDate } from '@/src/shared/utils/dmyDate';
import { caretAfterDigits } from '../../../domain/credentialDates';
import type { FieldProblem } from '../../../domain/credentialForm';
import FormField from './FormField';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  problem?: FieldProblem;
}

/** A DD/MM/YYYY field that adds the slashes as the agent types and keeps the caret after the same digit. */
const DateField: React.FC<Props> = ({ label, value, onChange, problem }) => {
  const { t } = useTranslation(['account']);
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const cursor = input.selectionStart ?? input.value.length;
    const formatted = autoFormatDate(input.value);
    const digitsBefore = (input.value.slice(0, cursor).match(/\d/g) ?? []).length;
    onChange(formatted);
    requestAnimationFrame(() => {
      if (input !== document.activeElement) return;
      const pos = caretAfterDigits(formatted, digitsBefore);
      input.setSelectionRange(pos, pos);
    });
  };
  return (
    <FormField
      label={label}
      value={value}
      onChange={handleChange}
      problem={problem}
      placeholder={t('account:ui.credentialsSection.ddMmYyyy', 'DD/MM/YYYY')}
      maxLength={10}
      inputMode="numeric"
    />
  );
};

export default DateField;
