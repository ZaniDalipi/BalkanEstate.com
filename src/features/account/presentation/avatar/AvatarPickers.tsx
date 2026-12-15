import React from 'react';

/** A choice with its label already translated. */
export interface LabelledChoice {
  value: string;
  label: string;
}

/** A titled group of choices in the avatar builder. */
export const OptionSection: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="bg-white/30 backdrop-blur-sm rounded-2xl p-4 border border-white/40">
    <p className="block text-xs font-semibold text-neutral-600 uppercase tracking-wide mb-2.5">{label}</p>
    {children}
  </div>
);

interface PickerProps {
  items: LabelledChoice[];
  selected: string;
  onSelect: (value: string) => void;
}

/** Round colour swatches, named by their title. */
export const ColorPicker: React.FC<PickerProps> = ({ items, selected, onSelect }) => (
  <div className="flex flex-wrap gap-2">
    {items.map((c) => (
      <button
        key={c.value}
        type="button"
        title={c.label}
        aria-label={c.label}
        aria-pressed={selected === c.value}
        onClick={() => onSelect(c.value)}
        className={`w-9 h-9 rounded-full border-2 transition-all shadow-sm ${
          selected === c.value
            ? 'border-primary scale-110 shadow-md ring-2 ring-primary/30'
            : 'border-white/60 hover:border-white hover:scale-105'
        }`}
        style={{ backgroundColor: `#${c.value}` }}
      />
    ))}
  </div>
);

/** Labelled pills, one chosen. */
export const PillPicker: React.FC<PickerProps> = ({ items, selected, onSelect }) => (
  <div className="flex flex-wrap gap-1.5">
    {items.map((item) => (
      <button
        key={item.value}
        type="button"
        aria-pressed={selected === item.value}
        onClick={() => onSelect(item.value)}
        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all border backdrop-blur-sm ${
          selected === item.value
            ? 'bg-primary/80 text-white border-primary/40 shadow-md shadow-primary/20'
            : 'bg-white/40 text-neutral-600 border-white/50 hover:border-primary/30 hover:bg-white/60'
        }`}
      >
        {item.label}
      </button>
    ))}
  </div>
);
