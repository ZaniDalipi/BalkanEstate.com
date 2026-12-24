import React from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { MicrophoneIcon, SearchIcon } from '@/src/shared/icons';
import type { useSearchBox } from '@/src/shared/hooks/useSearchBox';
import type { BusinessCategory } from '@/src/shared/types/businessListing.types';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';

const POPULAR: BusinessCategory[] = ['construction', 'renovation', 'cleaning', 'moving', 'architecture', 'plumbing'];

export interface DirectorySearchBoxProps {
  box: ReturnType<typeof useSearchBox>;
  onCategory: (category: string) => void;
}

/** Type, speak, or pick a popular category. */
const DirectorySearchBox: React.FC<DirectorySearchBoxProps> = ({ box, onCategory }) => {
  const { t } = useTranslation('businessDirectory');
  const { isListening, voiceSupported, startVoiceSearch, stopVoiceSearch } = useVoiceSearch(box.submit);

  return (
  <motion.div
    className="max-w-2xl mx-auto"
    initial={{ opacity: 0, y: 24, scale: 0.97 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    transition={{ delay: 0.35, type: 'spring', stiffness: 300, damping: 28 }}
  >
    <div className="relative bg-white/10 backdrop-blur-md rounded-2xl p-4 sm:p-6 border border-white/20 shadow-lg">
      <form onSubmit={(e) => {
          e.preventDefault();
          box.submit();
        }}>
        <div className="relative">
          <div className="absolute inset-y-0 left-3 sm:left-4 flex items-center pointer-events-none">
            <SearchIcon className={`w-5 h-5 transition-colors duration-300 ${box.text ? 'text-primary' : 'text-white/50'}`} />
          </div>
          <input
            type="text"
            value={box.text}
            onChange={(e) => box.type(e.target.value)}
            aria-label={t('search.placeholder')}
              placeholder={isListening ? t('voiceSearch.listening') : t('search.placeholder')}
            className={`w-full pl-10 sm:pl-12 pr-36 sm:pr-40 py-3 sm:py-4 bg-white/10 border rounded-xl sm:rounded-2xl text-white placeholder-white/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all duration-300 text-sm sm:text-base ${isListening ? 'border-red-400/60 ring-2 ring-red-400/20' : 'border-white/20'}`}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {/* Voice search button */}
            {voiceSupported && (
              <motion.button
                type="button"
                onClick={isListening ? stopVoiceSearch : startVoiceSearch}
                className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                  isListening
                    ? 'bg-red-500 text-white'
                    : 'bg-white/10 text-white/60 hover:bg-white/20 hover:text-white'
                }`}
                whileTap={{ scale: 0.9 }}
                aria-label={isListening ? t('voiceSearch.stop') : t('voiceSearch.start')}
                title={isListening ? t('voiceSearch.stop') : t('voiceSearch.start')}
              >
                <MicrophoneIcon className="w-4 h-4" />
              </motion.button>
            )}
            <motion.button
              type="submit"
              className="bg-primary hover:bg-primary-dark text-white rounded-lg sm:rounded-xl px-4 py-2 text-xs font-bold sm:px-6 sm:py-2.5 sm:text-sm transition-colors"
              whileTap={{ scale: 0.95 }}
            >
              {t('search.button')}
            </motion.button>
          </div>
        </div>
      </form>

      {/* Popular categories */}
      <AnimatePresence>
        {!box.text && (
          <motion.div
            className="text-center mt-4"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <p className="text-white/50 text-xs mb-2">{t('hero.popularCategories')}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {POPULAR.map((cat, i) => (
                <motion.button
                  key={cat}
                  type="button"
                  onClick={() => onCategory(cat)}
                  className="bg-white/10 hover:bg-white/20 border border-white/20 rounded-lg px-3 py-1.5 text-xs text-white/80 hover:text-white transition-colors"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  {t(`categories.${cat}`)}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  </motion.div>
  );
};

export default DirectorySearchBox;
