import React from 'react';

/** The input class of the become-an-agent form. */
export const INPUT_CLS =
  'w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 ' +
  'transition-all placeholder:text-gray-300 disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed';

export const LABEL_CLS = 'flex items-center gap-1.5 text-[11px] font-semibold text-gray-400 uppercase tracking-widest select-none';

interface Props {
  id?: string;
  label: string;
  icon: React.ReactNode;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

/** A labelled field with its icon and a hint below. */
const ModalField: React.FC<Props> = ({ id, label, icon, hint, required, children }) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className={LABEL_CLS}>
      {icon}
      {label}
      {required && <span className="text-red-400 normal-case tracking-normal font-normal">*</span>}
    </label>
    {children}
    {hint && <p className="text-xs text-gray-400 leading-relaxed">{hint}</p>}
  </div>
);

export default ModalField;
