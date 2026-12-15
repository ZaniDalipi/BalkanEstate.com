import React from 'react';

/** The result cards' containment and fly-in animation. */
const PropertyListStyles = () => (
  <style>{`
    /* Layout and style containment only — deliberately NOT paint.
       Paint containment clips a child to this box, and the card paints
       outside it on hover: it lifts 6px and casts a shadow past all four
       edges. With paint containment the lift was sliced off flat, squaring
       the rounded top corners and leaving a hard grey band where the top
       edge and its shadow should be. content-visibility: auto implies paint
       containment too, so it cannot come back either; the list is paginated
       at ITEMS_PER_PAGE, so it was never carrying much of the load. */
    .property-card-container {
      contain: layout style;
    }

    .property-grid-loading {
      opacity: 0.6;
      pointer-events: none;
    }

    @keyframes cardSlideUp {
      0% {
        opacity: 0;
        transform: translateY(40px) scale(0.97);
      }
      50% {
        opacity: 1;
      }
      75% {
        transform: translateY(-4px) scale(1.01);
      }
      100% {
        opacity: 1;
        transform: translateY(0) scale(1);
      }
    }

    .card-entrance-fly {
      opacity: 0;
      animation: cardSlideUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      animation-delay: var(--card-delay, 0ms);
    }
  `}</style>
);

export default PropertyListStyles;
