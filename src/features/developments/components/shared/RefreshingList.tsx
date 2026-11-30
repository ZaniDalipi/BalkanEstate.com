import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LoadingState } from './States';
import { useRefreshing } from './useRefreshing';

interface RefreshingListProps {
  /** What decides the content (filters, page, sort…): a change shows the placeholders. */
  signature: string;
  /** The new data is still on its way (e.g. TanStack Query's isPlaceholderData). */
  pending?: boolean;
  /** Placeholder rows to show meanwhile. */
  rows?: number;
  children: React.ReactNode;
}

/**
 * A list that changed in place (another page, filter or sort): placeholder
 * rows while the new data loads, or for a moment when it is already there,
 * then the new rows fade in. Never the old rows dimmed and pretending.
 */
export const RefreshingList: React.FC<RefreshingListProps> = ({ signature, pending, rows = 5, children }) => {
  const reduced = useReducedMotion();
  const refreshing = useRefreshing(signature);
  if (pending || refreshing) return <LoadingState rows={rows} />;
  return (
    <motion.div
      key={signature}
      initial={{ opacity: 0, y: reduced ? 0 : 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
};
