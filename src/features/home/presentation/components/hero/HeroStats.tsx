import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import AnimatedNumber from './AnimatedNumber';
import type { PlatformStats } from './usePlatformStats';

// The exact count, not "84+": these are real totals, not lower bounds.
const formatStat = (value: number): string => (value > 0 ? value.toLocaleString('en-US') : '—');

/** The glass strip of four counts; a shimmering block stands in for each until it loads. */
const HeroStats: React.FC<{ stats: PlatformStats | undefined }> = ({ stats }) => {
  const { t } = useTranslation(['home', 'search']);
  const items = useMemo(() => [
    { value: stats ? formatStat(stats.properties) : '—', label: t('home:stats.properties'), delay: 200 },
    { value: stats ? String(stats.countries) : '—', label: t('home:stats.countries'), delay: 400 },
    { value: stats ? formatStat(stats.agents) : '—', label: t('home:stats.agents'), delay: 600 },
    { value: stats ? String(stats.languages) : '—', label: t('home:stats.languages'), delay: 800 },
  ], [stats, t]);

  return (
    <div className="mt-10 sm:mt-12 landscape:mt-6 max-w-3xl mx-auto hero-fade-up" style={{ animationDelay: '0.32s' }}>
      <div style={{
        borderRadius: '20px', padding: '1rem 1.5rem', background: 'rgba(255,255,255,0.7)',
        backdropFilter: 'blur(24px) saturate(180%)', WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.6)',
        boxShadow: '0 8px 32px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -1px 0 rgba(255,255,255,0.3)',
        position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: 0, left: '5%', right: '5%', height: '1px',
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.95) 30%, rgba(255,255,255,0.95) 70%, transparent)',
          pointerEvents: 'none',
        }} />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-8">
          {items.map((stat, i) => (
            <div key={i} className="text-center">
              <div className="text-xl sm:text-2xl md:text-3xl font-bold text-slate-900 leading-none">
                {stat.value !== '—' ? (
                  <AnimatedNumber value={stat.value} delay={stat.delay} />
                ) : (
                  <span className="inline-block w-12 h-6 sm:h-8 bg-slate-100 rounded animate-pulse" />
                )}
              </div>
              <div className="text-[10px] sm:text-xs text-slate-400 mt-1 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default HeroStats;
