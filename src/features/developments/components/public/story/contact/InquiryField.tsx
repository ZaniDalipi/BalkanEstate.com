import React from 'react';

interface InquiryFieldProps {
  id: string;
  label: string;
  /** Shown under the field, announced, and linked to it with aria-describedby. */
  error?: string;
  /** One input, select or textarea; it gets the id and the error wiring. */
  children: React.ReactElement<Record<string, unknown>>;
}

/** A labelled form field with its reason next to it when it was refused. */
export const InquiryField: React.FC<InquiryFieldProps> = ({ id, label, error, children }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 ml-1 block text-[13px] font-medium text-slate-500">{label}</label>
    {React.cloneElement(children, { id, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-error` : undefined })}
    {error && (
      <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-red-600">{error}</p>
    )}
  </div>
);
