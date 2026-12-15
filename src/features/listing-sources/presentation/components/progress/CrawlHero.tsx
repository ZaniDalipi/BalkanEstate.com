import React, { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ProgressPhase } from '../../../domain/progressView';

interface CrawlHeroProps {
  phase: ProgressPhase;
  fetched: number;
  processed: number;
  currentTitle?: string;
  currentUrl?: string;
  sourceHost: string;
}

const CrawlHero: React.FC<CrawlHeroProps> = memo(({ phase, fetched, processed, currentTitle, currentUrl, sourceHost }) => {
  const { t } = useTranslation('listingFeeds');

  return (
    <div className={`relative rounded-2xl overflow-hidden border ${
      phase === 'error'
        ? 'bg-red-50 border-red-100'
        : 'bg-gradient-to-br from-slate-50 via-white to-emerald-50/50 border-gray-100'
    }`} style={{ minHeight: 128 }}>

      {/* Subtle dot grid */}
      <div className="absolute inset-0 opacity-50" style={{
        backgroundImage: 'radial-gradient(circle, #d1d5db 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}/>

      {/* Radar rings (discovering) */}
      {phase === 'discovering' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-28 h-28 rounded-full border border-emerald-300/50 absolute" style={{ animation: 'ring-expand 2s ease-out infinite 0s' }}/>
          <div className="w-28 h-28 rounded-full border border-emerald-300/50 absolute" style={{ animation: 'ring-expand 2s ease-out infinite 0.66s' }}/>
          <div className="w-28 h-28 rounded-full border border-emerald-300/50 absolute" style={{ animation: 'ring-expand 2s ease-out infinite 1.33s' }}/>
          <div className="w-44 h-44 absolute rounded-full overflow-hidden" style={{ animation: 'radar-spin 3s linear infinite' }}>
            <div className="absolute inset-0" style={{
              background: 'conic-gradient(from 0deg, transparent 82%, rgba(16,185,129,0.18) 100%)',
              borderRadius: '50%',
            }}/>
          </div>
        </div>
      )}

      {/* Scan line (syncing) */}
      {phase === 'syncing' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
          <div className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-emerald-300/25 to-transparent"
               style={{ animation: 'scan-sweep 2.2s ease-in-out infinite' }}/>
        </div>
      )}

      {/* Content */}
      <div className="relative z-10 px-5 py-5 flex flex-col items-center justify-center gap-3 text-center" style={{ minHeight: 128 }}>

        {/* discovering */}
        {phase === 'discovering' && (
          <>
            <div className="w-10 h-10 rounded-full bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shadow-sm"
                 style={{ animation: 'pulse-glow 1.8s ease-in-out infinite' }}>
              <SoftIcon name="globe" className="w-7 h-7" />
            </div>
            <div>
              <p className="text-emerald-700 font-semibold text-sm tracking-wide">{t('crawlScanning')}</p>
              <p className="text-emerald-500 text-xs mt-0.5 font-mono">{sourceHost}</p>
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 0.2, 0.4].map(d => (
                <span key={d} className="w-1.5 h-1.5 rounded-full bg-emerald-400"
                      style={{ animation: `pulse-dot 1.2s ease-in-out ${d}s infinite` }}/>
              ))}
            </div>
          </>
        )}

        {/* syncing */}
        {phase === 'syncing' && (
          <div className="w-full max-w-full">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-emerald-600 font-mono uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" style={{ animation: 'pulse-dot 1s infinite' }}/>
                {t('crawlFetchingListing', { current: processed + 1, total: fetched })}
              </span>
              <span className="text-[10px] text-gray-400 font-mono">{Math.round((processed / Math.max(1, fetched)) * 100)}%</span>
            </div>
            {currentTitle && (
              <p className="text-gray-800 text-sm font-semibold truncate text-left mb-1">{currentTitle}</p>
            )}
            {currentUrl && (
              <div className="bg-gray-100 rounded-lg px-3 py-2 flex items-center gap-2 overflow-hidden border border-gray-200/80">
                <span className="text-emerald-500 text-xs flex-shrink-0">›</span>
                <span className="text-gray-500 text-[11px] font-mono truncate flex-1">{currentUrl}</span>
                <span className="w-0.5 h-3.5 bg-emerald-500 flex-shrink-0" style={{ animation: 'blink-cursor 1s step-end infinite' }}/>
              </div>
            )}
            {!currentUrl && !currentTitle && (
              <div className="bg-gray-100 rounded-lg px-3 py-2 border border-gray-200/80">
                <span className="text-gray-400 text-[11px] font-mono">{t('crawlWaitingNext')}</span>
              </div>
            )}
          </div>
        )}

        {/* finished */}
        {phase === 'finished' && (
          <>
            <div className="w-11 h-11 rounded-full bg-white border border-emerald-200 text-emerald-500 flex items-center justify-center shadow-sm"
                 style={{ animation: 'pop-in 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards' }}>
              <SoftIcon name="check" className="w-8 h-8" />
            </div>
            <p className="text-emerald-700 font-semibold text-sm">{t('importComplete')}</p>
          </>
        )}

        {/* error */}
        {phase === 'error' && (
          <>
            <div className="w-11 h-11 rounded-full bg-white border border-red-200 text-red-400 flex items-center justify-center shadow-sm">
              <SoftIcon name="warning" className="w-8 h-8" />
            </div>
            <p className="text-red-600 font-semibold text-sm">{t('importFailed')}</p>
          </>
        )}
      </div>
    </div>
  );
});
CrawlHero.displayName = 'CrawlHero';

export default CrawlHero;
