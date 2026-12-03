import React from 'react';

/** One loan-term preset in the term picker. */
const TermButton: React.FC<{ term: number, selectedTerm: number, onClick: (term: number) => void, yrsLabel: string }> = ({ term, selectedTerm, onClick, yrsLabel }) => (
    <button
        type="button"
        onClick={() => onClick(term)}
        className={`px-2 py-2.5 sm:py-1.5 rounded-full text-xs font-semibold transition-all duration-300 flex-grow text-center ${
            selectedTerm === term
            ? 'bg-primary text-white shadow-md shadow-primary/25'
            : 'text-neutral-600 hover:bg-neutral-200'
        }`}
    >
        {term} {yrsLabel}
    </button>
);

export default TermButton;
