import React from 'react';

/** A toolbar button that acts on mouse down, so the editor keeps its selection. */
const ToolbarBtn: React.FC<{
  title: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}> = ({ title, onClick, disabled, children }) => (
  <button
    type="button"
    title={title}
    disabled={disabled}
    onMouseDown={e => { e.preventDefault(); onClick(); }}
    className="w-7 h-7 flex items-center justify-center text-xs font-medium text-slate-600 rounded hover:bg-neutral-100 hover:text-slate-900 disabled:opacity-40 transition-colors"
  >
    {children}
  </button>
);

export default ToolbarBtn;
