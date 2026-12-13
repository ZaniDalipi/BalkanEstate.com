import React, { useId } from 'react';
import { useClockTimeInput } from './useClockTimeInput';

interface ClockTimeInputProps {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  className?: string;
  /** The form's own reason, shown before the field's own check. */
  error?: string;
  'aria-label'?: string;
}

/**
 * A bare 24-hour hh:mm input, for forms with their own label and styling.
 * Its problem shows right under it (role="alert").
 */
export const ClockTimeInput: React.FC<ClockTimeInputProps> = ({ id, value, onChange, className = '', error, ...aria }) => {
  const autoId = useId();
  const inputId = id ?? autoId;
  const { inputProps, error: shown } = useClockTimeInput(value, onChange, error);
  return (
    <>
      <input
        {...inputProps}
        {...aria}
        id={inputId}
        aria-invalid={shown ? true : undefined}
        aria-describedby={shown ? `${inputId}-error` : undefined}
        className={`${className} ${shown ? '!border-red-400' : ''}`}
      />
      {shown && <p id={`${inputId}-error`} role="alert" className="mt-1 text-sm text-red-600">{shown}</p>}
    </>
  );
};
