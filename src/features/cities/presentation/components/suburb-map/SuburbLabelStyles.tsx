import React from 'react';

/** Tooltip options of the permanent polygon labels. */
export const LABEL_TOOLTIP = { permanent: true, direction: 'center', className: 'municipality-label' } as const;

/** Styles of the permanent polygon labels (`labelHtml`). */
const SuburbLabelStyles: React.FC = () => (
  <style>{`
        /* Permanent polygon label */
        .municipality-label {
          background: rgba(255, 255, 255, 0.88) !important;
          border: none !important;
          border-radius: 5px !important;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18) !important;
          padding: 3px 7px !important;
          pointer-events: none !important;
          white-space: nowrap !important;
          backdrop-filter: blur(2px);
        }
        .municipality-label::before { display: none !important; }

        .mlabel-name {
          font-size: 10.5px !important;
          font-weight: 700 !important;
          color: #111 !important;
          line-height: 1.3 !important;
          letter-spacing: 0.01em !important;
        }
        .mlabel-sub {
          font-size: 9px !important;
          font-weight: 500 !important;
          color: #555 !important;
          line-height: 1.2 !important;
          letter-spacing: 0.02em !important;
        }
        .mlabel-price {
          font-size: 9.5px !important;
          font-weight: 600 !important;
          color: #e67e22 !important;
          line-height: 1.2 !important;
        }
      `}</style>
);

export default SuburbLabelStyles;
