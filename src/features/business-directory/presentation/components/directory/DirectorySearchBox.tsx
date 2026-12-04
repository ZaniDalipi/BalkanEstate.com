import React from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { SearchIcon, MicrophoneIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { categoryIcon } from '../categoryStyle';
import { POPULAR_CATEGORIES } from '../../../domain/directoryFilters';
import type { useVoiceSearch } from '../../hooks/useVoiceSearch';

interface DirectorySearchBoxProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  voice: ReturnType<typeof useVoiceSearch>;
  onCategory: (category: string) => void;
}

/** The glass search box with voice search, and popular categories while it is empty. */
const DirectorySearchBox: React.FC<DirectorySearchBoxProps> = ({ value, onChange, onSubmit, voice, onCategory }) => {
  const { t } = useTranslation('businessDirectory');
  const listening = voice.isListening;
  return (
    <div className="liquid-dark rounded-[24px] p-3 sm:rounded-[30px] sm:p-5 md:p-6">
      <form onSubmit={onSubmit}>
        <div className="relative">
          <div className="absolute inset-y-0 left-3 sm:left-4 flex items-center pointer-events-none">
            <SearchIcon className={`w-5 h-5 transition-colors duration-300 ${value ? 'text-primary' : 'text-white/50'}`} />
          </div>
          <input
            type="text"
            value={value}
            onChange={e => onChange(e.target.value)}
            placeholder={listening ? t('voiceSearch.listening') : t('search.placeholder')}
            className={`w-full pl-10 sm:pl-12 pr-36 sm:pr-40 py-3 sm:py-4 bg-white/10 border rounded-xl sm:rounded-2xl text-white placeholder-white/40 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all duration-300 text-sm sm:text-base ${listening ? 'border-red-400/60 ring-2 ring-red-400/20' : 'border-white/20'}`}
          />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            {voice.supported && (
              <motion.button
                type="button"
                onClick={listening ? voice.stop : voice.start}
                className={`relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                  listening ? 'bg-red-500 text-white' : 'bg-white/10 text-white/60 hover:bg-white/20 hover:text-white'
                }`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                aria-label={listening ? t('voiceSearch.stop') : t('voiceSearch.start')}
                title={listening ? t('voiceSearch.stop') : t('voiceSearch.start')}
              >
                <MicrophoneIcon className="w-4 h-4" />
                {listening && (
                  <>
                    <motion.span className="absolute inset-0 rounded-lg border-2 border-red-400" animate={{ scale: [1, 1.4], opacity: [0.6, 0] }} transition={{ duration: 1, repeat: Infinity }} />
                    <motion.span className="absolute inset-0 rounded-lg border-2 border-red-400" animate={{ scale: [1, 1.6], opacity: [0.4, 0] }} transition={{ duration: 1, repeat: Infinity, delay: 0.3 }} />
                  </>
                )}
              </motion.button>
            )}
            <motion.button type="submit" className="liquid-tint rounded-full px-4 py-2 text-xs font-bold sm:px-6 sm:py-2.5 sm:text-sm" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}>
              {t('search.button')}
            </motion.button>
          </div>
        </div>
      </form>

      <AnimatePresence>
        {!value && (
          <motion.div
            className="text-center mt-4"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
          >
            <p className="text-white/50 text-xs mb-2">{t('hero.popularCategories')}</p>
            <div className="flex flex-wrap justify-center gap-2">
              {POPULAR_CATEGORIES.map((cat, i) => (
                <motion.button
                  key={cat}
                  type="button"
                  onClick={() => onCategory(cat)}
                  className="liquid-dark rounded-full px-3 py-1.5 text-xs text-white/85 hover:text-white"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + i * 0.05 }}
                  whileHover={{ scale: 1.05, y: -1 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <SoftIcon name={categoryIcon(cat)} className="inline-block w-4 h-4 mr-0.5 align-[-3px]" /> {t(`categories.${cat}`)}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DirectorySearchBox;
