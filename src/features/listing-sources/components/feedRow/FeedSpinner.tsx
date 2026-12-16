import React from 'react';

/** Small spinner that takes the colour of the text around it. */
const FeedSpinner: React.FC = () => (
  <span
    aria-hidden="true"
    className="inline-block h-3.5 w-3.5 flex-shrink-0 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none"
  />
);

export default FeedSpinner;
