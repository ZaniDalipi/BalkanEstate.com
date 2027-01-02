import React, { useId } from 'react';
import { DateInput, type DateInputProps } from '../forms/DateInput';

interface DateFieldProps extends Omit<DateInputProps, 'className'> { label: string; helperText?: string }

/** `Input` for a date: label, field and the reason or hint under it. */
export const DateField: React.FC<DateFieldProps> = ({ label, helperText, required, ...field }) => {
  const id = useId();
  return (
    <div className="w-full">
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}{required && <span className="ml-0.5 text-red-500" aria-hidden="true">*</span>}
      </label>
      <DateInput {...field} id={id} required={required} aria-describedby={helperText ? `${id}-help` : undefined}
        className="block w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:opacity-60 sm:px-4 sm:py-2 sm:text-sm" />
      {helperText && !field.error && <p id={`${id}-help`} className="mt-1.5 text-sm text-gray-500">{helperText}</p>}
    </div>
  );
};
