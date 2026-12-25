/** The 3D tilt and smooth-zoom styles of the Leaflet map, added to the page once when the map module loads. */

// CSS for 3D perspective camera effect
const inject3DPerspectiveStyles = () => {
  const styleId = 'map-3d-perspective-styles';
  if (document.getElementById(styleId)) return;

  const style = document.createElement('style');
  style.id = styleId;
  style.textContent = `
    /* 3D perspective container - OneGeo-style isometric view */
    .map-3d-perspective-container {
      perspective: 1200px;
      perspective-origin: 50% 30%;
      overflow: hidden;
    }

    /* Map transforms for 3D mode - dramatic tilt like OneGeo */
    .map-3d-active {
      transform: rotateX(50deg) scale(1.15);
      transform-origin: center 85%;
      transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
    }

    /* Normal 2D mode */
    .map-3d-inactive {
      transform: rotateX(0deg) scale(1);
      transform-origin: center center;
      transition: transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
    }

    /* Ensure controls stay upright in 3D mode */
    .map-3d-active .leaflet-control-container {
      transform: rotateX(-50deg) translateY(-15%);
      transform-origin: center 20%;
    }

    /* Keep markers/popups properly oriented */
    .map-3d-active .leaflet-marker-pane,
    .map-3d-active .leaflet-popup-pane {
      transform: rotateX(-50deg);
      transform-origin: center 20%;
    }

    /* Horizon fade effect at the top */
    .map-3d-active::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      height: 25%;
      background: linear-gradient(to bottom, rgba(135, 206, 235, 0.4) 0%, rgba(135, 206, 235, 0.1) 50%, transparent 100%);
      pointer-events: none;
      z-index: 1000;
    }

    /* Smooth shadow for 3D depth effect */
    .map-3d-active::after {
      content: '';
      position: absolute;
      bottom: -30px;
      left: 5%;
      right: 5%;
      height: 60px;
      background: radial-gradient(ellipse at center, rgba(0,0,0,0.2) 0%, transparent 70%);
      pointer-events: none;
      z-index: -1;
    }

    /* Smooth zoom - same timing as UI button transitions (0.3s ease-out) */
    .leaflet-container {
      -webkit-tap-highlight-color: transparent;
      touch-action: pan-x pan-y;
    }

    /* Smooth zoom transition - same as button animations (0.3s ease-out) */
    .leaflet-zoom-animated {
      transition: transform 0.3s ease-out !important;
    }

    .leaflet-zoom-anim .leaflet-zoom-animated {
      transition: transform 0.3s ease-out !important;
    }

    /* Smooth tile fade - matches button animations */
    .leaflet-fade-anim .leaflet-tile {
      transition: opacity 0.3s ease-out !important;
    }

    .leaflet-tile-container {
      will-change: transform;
    }

    .leaflet-tile {
      will-change: opacity;
    }

    /* GPU acceleration */
    .leaflet-tile-pane,
    .leaflet-tile,
    .leaflet-marker-icon,
    .leaflet-popup {
      transform: translate3d(0, 0, 0);
      backface-visibility: hidden;
      -webkit-backface-visibility: hidden;
    }

    /* Cleaner tile rendering */
    .map-tiles img {
      image-rendering: -webkit-optimize-contrast;
      image-rendering: crisp-edges;
    }
  `;
  document.head.appendChild(style);
};

// Initialize styles
if (typeof window !== 'undefined') {
  inject3DPerspectiveStyles();
}

export {};
