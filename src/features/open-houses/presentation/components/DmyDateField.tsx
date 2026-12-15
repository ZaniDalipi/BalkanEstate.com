import React from 'react';
import { useDmyDateInput } from '@/src/shared/components/forms/useDmyDateInput';
import FormField from './FormField';

interface DmyDateFieldProps {
  label: string;
  value: string; // dd/mm/yyyy (possibly half typed)
  onChange: (value: string) => void;
  error?: string;
  /** Earliest and latest day allowed; checked as soon as the date is complete. */
  min?: Date;
  max?: Date;
}

/**
 * A date typed as dd/mm/yyyy — the same on every device. (The browser's own
 * date picker shows whatever order the phone's locale uses.) Only digits that
 * can still make a real date are accepted, and a complete date is checked at
 * once, so a mistake shows before the form is sent.
 */
const DmyDateField: React.FC<DmyDateFieldProps> = ({ label, value, onChange, error, min, max }) => {
  const { inputProps, error: shown } = useDmyDateInput(value, onChange, { error, min, max });
  return <FormField label={label} {...inputProps} error={shown} />;
};

export default DmyDateField;
