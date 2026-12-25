import React from 'react';
import { inputClasses, labelClasses, errorClasses } from './contactFormClasses';

interface Props {
  id: string;
  name: string;
  type: 'text' | 'email';
  value: string;
  label: string;
  autoComplete: string;
  error?: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
}

/** A text field with a floating label and its error below. */
export const ContactTextField: React.FC<Props> = ({ id, name, type, value, label, autoComplete, error, onChange }) => (
    <div className="relative">
      <input
        type={type}
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        className={`${inputClasses} ${error ? 'border-red-300 focus:ring-red-200' : ''}`}
        placeholder=" "
        autoComplete={autoComplete}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      <label htmlFor={id} className={labelClasses}>
        {label} *
      </label>
      {error && (
        <p id={`${name}-error`} className={errorClasses}>{error}</p>
      )}
    </div>
);
