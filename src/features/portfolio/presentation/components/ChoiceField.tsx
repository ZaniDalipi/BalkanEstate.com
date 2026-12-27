import React, { useId } from 'react';
import { FIELD, LABEL } from './filterStyles';

interface ChoiceFieldProps<T extends string | number> {
  label: string;
  /** The choice that asks for nothing. */
  any: string;
  value: T | null;
  choices: readonly T[];
  name: (choice: T) => string;
  onChange: (choice: T | null) => void;
  className?: string;
}

/** One of a few, or any. */
function ChoiceField<T extends string | number>({ label, any, value, choices, name, onChange, className = 'col-span-2 sm:col-span-1' }: ChoiceFieldProps<T>): React.ReactElement {
  const id = useId();
  // A link can ask for something nobody here has: it is still shown as chosen.
  const all = value !== null && !choices.includes(value) ? [value, ...choices] : choices;

  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={id} className={LABEL}>{label}</label>
      <select
        id={id}
        value={value ?? ''}
        onChange={(e) => onChange(all.find((choice) => String(choice) === e.target.value) ?? null)}
        className={`select-chevron ${FIELD} pl-3`}
      >
        <option value="">{any}</option>
        {all.map((choice) => <option key={choice} value={choice}>{name(choice)}</option>)}
      </select>
    </div>
  );
}

export default ChoiceField;
