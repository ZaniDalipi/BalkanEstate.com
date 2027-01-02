import React from 'react';
import PhoneInput from '@/src/shared/components/ui/PhoneInput';
import { usePhoneProblem } from '@/src/shared/phone';

interface PhoneFieldProps {
  label: string;
  value: string;
  onChange: (phone: string) => void;
  /** Dial code to start with while the field is empty, such as '+389'. */
  defaultCountryCode?: string;
  /** The form's reason after saving. What exactly is wrong with the number is said instead, when we know it. */
  error?: string;
  disabled: boolean;
}

/** An optional phone number in the residence dashboard, with its label and the reason under it. */
export const PhoneField: React.FC<PhoneFieldProps> = ({ label, value, onChange, defaultCountryCode, error, disabled }) => {
  const id = React.useId();
  const problemOf = usePhoneProblem();
  const reason = error && (problemOf(value) ?? error);
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-gray-700">{label}</label>
      <PhoneInput
        id={id}
        value={value}
        onChange={onChange}
        defaultCountryCode={defaultCountryCode}
        error={reason}
        describedBy={reason ? `${id}-reason` : undefined}
        disabled={disabled}
      />
      {reason && <p id={`${id}-reason`} role="alert" className="mt-1.5 text-sm text-red-600">{reason}</p>}
    </div>
  );
};
