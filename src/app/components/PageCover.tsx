import React from 'react';
import { createPortal } from 'react-dom';
import { CircleSpinner } from '@/src/shared/components/ui/CircleSpinner';

/**
 * The screen between two pages on phones and tablets: plain white with the
 * app's circle, over everything including the top bar. It appears and goes in
 * one frame, with no motion of its own. See `usePageCover`.
 */
export const PageCover: React.FC = () => createPortal(
  <div
    className="fixed inset-0 z-[9998] flex touch-none items-center justify-center bg-white"
    data-testid="page-cover"
  >
    <CircleSpinner size="md" />
  </div>,
  document.body,
);
