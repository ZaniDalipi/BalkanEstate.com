import React from 'react';

/** The dock's animations (slide up, spinner, indeterminate line). */
const DockKeyframes: React.FC = () => (
  <style>{`
    @keyframes slide-up {
      from { opacity: 0; transform: translateY(12px); }
      to { opacity: 1; transform: translateY(0); }
    }
    .animate-slide-up { animation: slide-up 0.25s ease-out; }
    @keyframes dock-spin {
      to { transform: rotate(360deg); }
    }
    @keyframes dock-indet {
      0% { left: -33%; }
      100% { left: 100%; }
    }
  `}</style>
);

export default DockKeyframes;
