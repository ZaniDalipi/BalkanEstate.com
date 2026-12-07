import React from 'react';
import { useClockTimeInput } from '@/src/shared/components/forms/useClockTimeInput';
import FormField from './FormField';

interface ClockTimeFieldProps {
  label: string;
  value: string; // hh:mm (possibly half typed)
  onChange: (value: string) => void;
  error?: string;
}

/**
 * A time typed as hh:mm on a 24-hour clock, 00:00–23:59, the same on every
 * device (the browser's time picker shows AM/PM on some). No hour past 23, no
 * minute past 59, no minus sign or letters can be typed.
 */
const ClockTimeField: React.FC<ClockTimeFieldProps> = ({ label, value, onChange, error }) => {
  const { inputProps, error: shown } = useClockTimeInput(value, onChange, error);
  return <FormField label={label} {...inputProps} error={shown} />;
};

export default ClockTimeField;
