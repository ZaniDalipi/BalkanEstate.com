import React from 'react';

interface ListingFormHeaderProps {
  title: string;
  subtitle: string;
  backLabel: string;
  onBack: () => void;
}

/** The form's dark banner: back link, title and subtitle. */
const ListingFormHeader: React.FC<ListingFormHeaderProps> = ({ title, subtitle, backLabel, onBack }) => (
  <div className="bg-slate-900 relative overflow-hidden">
    <div className="relative z-10 max-w-2xl mx-auto px-4 py-8">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-white/70 hover:text-white font-medium mb-4 transition-colors"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
        </svg>
        {backLabel}
      </button>
      <h1 className="text-2xl sm:text-3xl font-bold text-white">{title}</h1>
      <p className="text-white/50 text-sm mt-1">{subtitle}</p>
    </div>
  </div>
);

export default ListingFormHeader;
