import React from 'react';

/** The list page's own keyframes and text-gradient classes. */
const AGENCIES_LIST_CSS = `
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes gradientX {
    0%, 100% {
      background-position: 0% 50%;
    }
    50% {
      background-position: 100% 50%;
    }
  }

  @keyframes meshFloat {
    0%, 100% {
      transform: translateY(0) rotateX(0deg);
    }
    50% {
      transform: translateY(-5px) rotateX(2deg);
    }
  }

  .animate-fade-in-up {
    animation: fadeInUp 0.8s ease-out forwards;
  }

  .animate-gradient-x {
        color: #0252CD;
      }

  .mesh-3d {
    perspective: 1000px;
    transform-style: preserve-3d;
  }

  .mesh-layer {
    transition: transform 0.1s ease-out;
  }
`;

const AgenciesListStyles: React.FC = () => <style>{AGENCIES_LIST_CSS}</style>;

export default AgenciesListStyles;
