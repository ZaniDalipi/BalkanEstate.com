import React from 'react';

/** The page's entrance, avatar pulse and pop-in animations. */
const PageAnimationStyles: React.FC = () => (
  <style>{`
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slide-up 0.6s ease-out forwards;
          opacity: 0;
        }
        @keyframes avatar-ring {
          0%   { box-shadow: 0 0 0 0 rgba(59,130,246,0.45); }
          60%  { box-shadow: 0 0 0 7px rgba(59,130,246,0); }
          100% { box-shadow: 0 0 0 0 rgba(59,130,246,0); }
        }
        .avatar-ring-pulse {
          animation: avatar-ring 2.2s ease-out infinite;
          border-radius: 9999px;
          pointer-events: none;
        }
        @keyframes pop-in {
          0%   { opacity: 0; transform: scale(0.9) translateY(8px); }
          60%  { opacity: 1; transform: scale(1.02) translateY(-2px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-pop-in {
          animation: pop-in 0.28s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes backdrop-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        .animate-backdrop-in {
          animation: backdrop-in 0.2s ease-out forwards;
        }
      `}</style>
);

export default PageAnimationStyles;
