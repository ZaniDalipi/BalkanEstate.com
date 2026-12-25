import React from 'react';

/** The banner's slide-up and its place above the phone's bottom bar and the contact button. */
export const ConsentStyles: React.FC = () => (
  <style>{`
        @keyframes cookie-slide-up {
          from { opacity: 0; transform: translateY(1rem); }
          to { opacity: 1; transform: translateY(0); }
        }
        .cookie-banner {
          animation: cookie-slide-up 0.3s ease-out;
          /* Sit directly on top of the mobile BottomNav (~3.5rem + safe area) */
          bottom: calc(3.75rem + env(safe-area-inset-bottom, 0px));
        }
        /* BottomNav is md:hidden, so from md up only the floating contact FAB needs clearing */
        @media (min-width: 768px) {
          .cookie-banner { bottom: 6rem; }
        }
      `}</style>
);
