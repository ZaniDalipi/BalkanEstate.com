import React from 'react';

/** A More filters section heading. */
const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="mb-2 text-sm font-semibold text-neutral-900">{children}</h3>
);

export default SectionTitle;
