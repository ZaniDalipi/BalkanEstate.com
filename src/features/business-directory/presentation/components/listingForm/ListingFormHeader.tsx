import React from 'react';

interface ListingFormHeaderProps {
  title: string;
  subtitle: string;
  backLabel: string;
  onBack: () => void;
  /** Id of the background grid pattern (unique per form). */
  gridId: string;
}

/** The form's dark banner: back link, title and subtitle. */
const ListingFormHeader: React.FC<ListingFormHeaderProps> = ({ title, subtitle, backLabel, onBack, gridId }) => (
  <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-indigo-900 relative overflow-hidden">
    <div className="absolute inset-0 opacity-10">
      <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={gridId} width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M 30 0 L 0 0 0 30" fill="none" stroke="white" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${gridId})`} />
      </svg>
    </div>
    <div className="absolute top-5 right-[15%] w-40 h-40 bg-violet-500/20 rounded-full blur-3xl" />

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
