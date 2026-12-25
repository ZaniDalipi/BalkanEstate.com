/** The marker animations (bounce, pulses, the fly-in), added to the page once when the markers load. */



// Inject CSS animations for map markers
export const injectMapMarkerStyles = () => {
  const styleId = 'map-marker-animations';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    @keyframes markerBounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-6px); }
    }

    @keyframes markerPulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.05); }
    }

    /* Premium Premiere - Rich Gold with pulsing glow */
    @keyframes glowPremium {
      0%, 100% {
        filter: drop-shadow(0 0 8px rgba(255, 180, 0, 0.9)) drop-shadow(0 0 16px rgba(255, 140, 0, 0.6));
      }
      50% {
        filter: drop-shadow(0 0 18px rgba(255, 200, 0, 1)) drop-shadow(0 0 30px rgba(255, 160, 0, 0.8));
      }
    }

    /* Border pulse animation for Premium */
    @keyframes borderPulsePremium {
      0%, 100% {
        stroke-width: 3;
        stroke: #FFB800;
      }
      50% {
        stroke-width: 5;
        stroke: #FFC700;
      }
    }

    /* Highlight Listing - Light Blue/Sky (2nd tier) */
    @keyframes glowHighlight {
      0%, 100% {
        filter: drop-shadow(0 0 6px rgba(14, 165, 233, 0.8)) drop-shadow(0 0 14px rgba(2, 132, 199, 0.5));
      }
      50% {
        filter: drop-shadow(0 0 14px rgba(56, 189, 248, 0.95)) drop-shadow(0 0 24px rgba(14, 165, 233, 0.7));
      }
    }

    /* Border pulse animation for Highlight - Light Blue */
    @keyframes borderPulseHighlight {
      0%, 100% {
        stroke-width: 3;
        stroke: #0EA5E9;
      }
      50% {
        stroke-width: 5;
        stroke: #38BDF8;
      }
    }

    /* Featured - Vibrant Pink glow */
    @keyframes glowFeatured {
      0%, 100% {
        filter: drop-shadow(0 0 5px rgba(236, 72, 153, 0.6)) drop-shadow(0 0 10px rgba(219, 39, 119, 0.4));
      }
      50% {
        filter: drop-shadow(0 0 10px rgba(244, 114, 182, 0.8)) drop-shadow(0 0 18px rgba(236, 72, 153, 0.5));
      }
    }

    /* Marker wrapper - stays in place, provides anchor point */
    .promoted-marker-wrapper {
      position: relative;
      background: transparent !important;
    }

    /* Remove default Leaflet divIcon background */
    .leaflet-div-icon {
      background: transparent !important;
      border: none !important;
    }

    /* Premium Premiere - Gold, glowing, bouncing with border pulse (TOP tier) */
    .promoted-marker-inner-premium {
      animation: markerBounce 2s ease-in-out infinite, glowPremium 1.5s ease-in-out infinite;
      transform-origin: center bottom;
    }
    .promoted-marker-inner-premium svg circle,
    .promoted-marker-inner-premium svg path:last-of-type {
      animation: borderPulsePremium 1.5s ease-in-out infinite;
    }

    /* Highlight Listing - Cyan/Teal, bouncing with border pulse */
    .promoted-marker-inner-highlight {
      animation: markerBounce 2.2s ease-in-out infinite, glowHighlight 1.8s ease-in-out infinite;
      transform-origin: center bottom;
    }
    .promoted-marker-inner-highlight svg circle,
    .promoted-marker-inner-highlight svg path:last-of-type {
      animation: borderPulseHighlight 1.8s ease-in-out infinite;
    }

    /* Featured - Subtle purple glow, gentle pulse (lower tier) */
    .promoted-marker-inner-featured {
      animation: glowFeatured 2.5s ease-in-out infinite, markerPulse 3s ease-in-out infinite;
      transform-origin: center bottom;
    }

    /* Standard promotion - just a subtle pulse */
    .promoted-marker-inner-standard {
      animation: markerPulse 3s ease-in-out infinite;
      transform-origin: center bottom;
    }

    /* Urgent Badge - Red pulsing glow for urgent properties */
    @keyframes glowUrgent {
      0%, 100% {
        filter: drop-shadow(0 0 6px rgba(239, 68, 68, 0.8)) drop-shadow(0 0 12px rgba(220, 38, 38, 0.5));
      }
      50% {
        filter: drop-shadow(0 0 14px rgba(248, 113, 113, 0.95)) drop-shadow(0 0 22px rgba(239, 68, 68, 0.7));
      }
    }

    /* Border pulse animation for Urgent */
    @keyframes borderPulseUrgent {
      0%, 100% {
        stroke-width: 3;
        stroke: #EF4444;
      }
      50% {
        stroke-width: 5;
        stroke: #F87171;
      }
    }

    /* Urgent marker - Red glow with bouncing effect */
    .promoted-marker-inner-urgent {
      animation: markerBounce 1.8s ease-in-out infinite, glowUrgent 1.5s ease-in-out infinite;
      transform-origin: center bottom;
    }
    .promoted-marker-inner-urgent svg circle,
    .promoted-marker-inner-urgent svg path:last-of-type,
    .promoted-marker-inner-urgent svg rect {
      animation: borderPulseUrgent 1.5s ease-in-out infinite;
    }

    /* ---- Marker entrance fly-in animation after splash screen ---- */
    @keyframes markerFlyIn {
      0% {
        opacity: 0;
        transform: translate(var(--fly-x, 0px), var(--fly-y, -300px)) scale(0.2) rotate(var(--fly-r, 0deg));
      }
      35% {
        opacity: 1;
      }
      65% {
        transform: translate(0px, -10px) scale(1.15) rotate(0deg);
      }
      82% {
        transform: translate(0px, 4px) scale(0.96) rotate(0deg);
      }
      100% {
        opacity: 1;
        transform: translate(0px, 0px) scale(1) rotate(0deg);
      }
    }

    .marker-entrance-fly {
      will-change: transform, opacity;
      animation: markerFlyIn 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
      animation-delay: var(--fly-delay, 0ms);
    }

    /* Google Maps marker entrance animation */
    @keyframes gmarkerFlyIn {
      0% {
        opacity: 0;
        transform: translate(var(--fly-x, 0px), var(--fly-y, -300px)) scale(0.2) rotate(var(--fly-r, 0deg));
      }
      35% {
        opacity: 1;
      }
      65% {
        transform: translate(0px, -8px) scale(1.18) rotate(0deg);
      }
      82% {
        transform: translate(0px, 3px) scale(0.95) rotate(0deg);
      }
      100% {
        opacity: 1;
        transform: translate(0px, 0px) scale(1) rotate(0deg);
      }
    }

    .gmarker-entrance-fly {
      will-change: transform, opacity;
      animation: gmarkerFlyIn 0.85s cubic-bezier(0.22, 1, 0.36, 1) both !important;
      animation-delay: var(--fly-delay, 0ms) !important;
    }

    /* Enhanced popup styles for promoted properties */
    .promoted-property-popup .leaflet-popup-content-wrapper {
      padding: 0;
      overflow: hidden;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
    }

    .promoted-property-popup .leaflet-popup-content {
      margin: 0;
      width: 100% !important;
    }

    .promoted-property-popup .leaflet-popup-tip {
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
  `;
  document.head.appendChild(style);
};

// Initialize styles
if (typeof window !== 'undefined') {
  injectMapMarkerStyles();
}
