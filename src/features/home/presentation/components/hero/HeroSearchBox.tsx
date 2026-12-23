import React from 'react';
import { useTranslation } from 'react-i18next';
import HeroSuggestionList from './HeroSuggestionList';
import { useHeroSearch } from './useHeroSearch';

type Focus = { lat: number; lng: number; zoom?: number } | null;

interface Props {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearch: (query?: string, focus?: Focus) => void;
}

const SEARCH_SHADOW = '0 2px 8px rgba(37,99,235,0.3), inset 0 1px 0 rgba(255,255,255,0.15)';
const SEARCH_SHADOW_HOVER = '0 4px 12px rgba(37,99,235,0.4), inset 0 1px 0 rgba(255,255,255,0.15)';

/** The liquid-glass search box with its suggestions. */
const HeroSearchBox: React.FC<Props> = ({ searchQuery, onSearchChange, onSearch }) => {
  const { t } = useTranslation(['home', 'search']);
  const box = useHeroSearch({ searchQuery, onSearchChange, onSearch });
  const focused = box.isFocused;

  return (
    <div className="mt-6 sm:mt-8 landscape:mt-4 max-w-2xl mx-auto relative z-20 hero-fade-up" style={{ animationDelay: '0.16s' }} ref={box.wrapperRef}>
      <div style={{
        position: 'relative', zIndex: 10, borderRadius: '20px',
        background: focused ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.75)',
        backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        border: focused ? '1px solid rgba(59,130,246,0.3)' : '1px solid rgba(226,232,240,0.8)',
        boxShadow: focused
          ? '0 0 0 3px rgba(59,130,246,0.1), 0 8px 32px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)'
          : '0 4px 16px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.9)',
        transition: 'all 0.3s ease',
      }}>
        <div style={{
          position: 'absolute', top: 0, left: '10%', right: '10%', height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95) 30%, rgba(255,255,255,0.95) 70%, transparent)',
          borderRadius: '20px 20px 0 0', pointerEvents: 'none', zIndex: 5,
        }} />

        <div className="flex items-center">
          <div className="pl-4 sm:pl-6 flex-shrink-0">
            {box.isSearching ? (
              <div className="w-4 h-4 sm:w-[18px] sm:h-[18px] border-2 border-blue-200 border-t-blue-500 rounded-full animate-spin" />
            ) : (
              <svg className={`w-4 h-4 sm:w-[18px] sm:h-[18px] transition-colors ${focused ? 'text-blue-500' : 'text-slate-400'}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
            )}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={box.onKeyDown}
            onFocus={box.onFocus}
            onBlur={box.onBlur}
            placeholder={t('home:hero.searchPlaceholder')}
            className="flex-1 py-3.5 sm:py-5 landscape:py-3 px-3 text-base text-slate-900 placeholder-slate-400 bg-transparent outline-none focus:outline-none focus:ring-0 min-w-0"
            style={{ boxShadow: 'none' }}
            aria-label={t('home:hero.searchPlaceholder')}
          />

          {searchQuery && (
            <button
              onClick={box.clear}
              className="mr-1 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100/50 transition-colors"
              aria-label={t('home:ui.heroSection.clear', 'Clear')}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}

          <button
            onClick={box.submit}
            style={{
              margin: '6px 8px', padding: '8px 20px', borderRadius: '14px', fontSize: '13px', fontWeight: 600, color: '#fff',
              background: '#0252CD', border: 'none', cursor: 'pointer', boxShadow: SEARCH_SHADOW, transition: 'all 0.2s ease', flexShrink: 0,
            }}
            onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = SEARCH_SHADOW_HOVER; }}
            onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = SEARCH_SHADOW; }}
            aria-label={t('home:hero.searchButton')}
          >
            {t('home:hero.searchButton')}
          </button>
        </div>

        {box.showSuggestions && <HeroSuggestionList groups={box.groups} query={searchQuery} onPick={box.pickSuggestion} />}
      </div>
    </div>
  );
};

export default HeroSearchBox;
