import React from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Property } from '@/src/shared/types/models';
import { useSwipeDeck } from '../../../hooks/ai/useSwipeDeck';
import SwipeCard from './SwipeCard';
import SwipeDone from './SwipeDone';
import { SwipeButtons, SwipeHeader } from './SwipeControls';

/**
 * The assistant's matches as a full-screen deck of cards to swipe. Rendered
 * on document.body, so ancestors with a transform (a new containing block
 * for fixed positioning) can't shrink it. The backdrop closes it once the
 * deck is done.
 */
const SwipeModal: React.FC<{
  isOpen: boolean;
  properties: Property[];
  onClose: () => void;
  onGoToFavorites: () => void;
}> = ({ isOpen, properties, onClose, onGoToFavorites }) => {
  const deck = useSwipeDeck(isOpen, properties, onClose);
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center"
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={deck.done ? onClose : undefined} />
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 30 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="relative z-10 flex flex-col items-center w-full max-w-md mx-4 max-h-[90vh]"
          >
            {deck.done ? (
              <SwipeDone savedCount={deck.savedCount} onGoToFavorites={onGoToFavorites} onClose={onClose} />
            ) : (
              <>
                <SwipeHeader position={deck.currentIndex + 1} total={properties.length} savedCount={deck.savedCount} onClose={onClose} />
                <div className="relative w-full aspect-[3/4] max-h-[60vh]">
                  <AnimatePresence mode="popLayout">
                    {deck.next && <SwipeCard key={deck.next.id} property={deck.next} onSwipe={() => {}} isTop={false} />}
                    {deck.top && <SwipeCard key={deck.top.id} property={deck.top} onSwipe={deck.swipe} isTop={true} exitDir={deck.lastSwipeDir} />}
                  </AnimatePresence>
                </div>
                <SwipeButtons onSkip={() => deck.swipe('left')} onVisit={deck.visit} onSave={() => deck.swipe('right')} />
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};

export default SwipeModal;
