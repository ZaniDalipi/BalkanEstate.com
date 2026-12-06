import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { SoftIcon } from '@/src/shared/illustrations';

/** The end of the deck: how many were saved, and the way on (favourites, or back to the chat). */
const SwipeDone: React.FC<{ savedCount: number; onGoToFavorites: () => void; onClose: () => void }> = ({ savedCount, onGoToFavorites, onClose }) => {
  const { t } = useTranslation(['search']);
  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-center text-center px-6 py-10">
      <div className="w-20 h-20 rounded-full bg-white/95 flex items-center justify-center mb-5 shadow-xl shadow-green-500/30">
        <SoftIcon name="heart" className="w-14 h-14" />
      </div>
      <h3 className="text-xl font-extrabold text-white mb-2">
        {savedCount > 0
          ? t('ai.swipeDone', { count: savedCount, defaultValue: '{{count}} properties saved!' })
          : t('ai.swipeNoneSaved', 'No properties saved')}
      </h3>
      <p className="text-sm text-white/70 mb-6">
        {savedCount > 0
          ? t('ai.swipeCheckFavorites', 'Check your favorites to compare them')
          : t('ai.swipeTryAgain', 'Try a different search to find your dream property')}
      </p>
      <div className="flex gap-3">
        {savedCount > 0 && (
          <button
            onClick={onGoToFavorites}
            className="px-6 py-3 bg-gradient-to-r from-primary to-blue-600 text-white font-bold rounded-2xl shadow-lg shadow-primary/30 hover:shadow-xl active:scale-[0.97] transition-all text-sm"
          >
            {t('ai.goToFavorites', 'Go to Favorites')}
          </button>
        )}
        <button
          onClick={onClose}
          className="px-6 py-3 bg-white/15 backdrop-blur-sm text-white font-bold rounded-2xl hover:bg-white/25 active:scale-[0.97] transition-all text-sm border border-white/20"
        >
          {t('ai.backToChat', 'Back to Chat')}
        </button>
      </div>
    </motion.div>
  );
};

export default SwipeDone;
