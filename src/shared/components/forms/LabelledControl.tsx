import React, { useId } from 'react';

/** Passed on to the input, select or textarea, so that the label and the reason belong to it. */
interface ControlProps {
  id: string;
  className: string;
  'aria-invalid': true | undefined;
  'aria-describedby': string | undefined;
}

interface Props {
  label: string;
  error?: string;
  /** Beside the label, e.g. how much room is left. */
  aside?: React.ReactNode;
  children: (control: ControlProps) => React.ReactNode;
}

/** Any form control under its label, with the reason right underneath when it is not right. */
const LabelledControl: React.FC<Props> = ({ label, error, aside, children }) => {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-semibold text-neutral-700">{label}</label>
        {aside}
      </div>
      {children({
        id,
        // text-base: iOS zooms the page into anything smaller
        className: `block min-h-[48px] w-full min-w-0 rounded-xl border bg-white px-3 py-2.5 text-base text-neutral-900 transition-shadow placeholder:text-neutral-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 ${error ? 'border-red-400' : 'border-neutral-300'}`,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error ? errorId : undefined,
      })}
      {error && <p id={errorId} role="alert" className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
};

export default LabelledControl;
