import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { getCityFallbackGradient } from '@/src/infrastructure/media/mediaConfig';
import { cityImageSources } from '../../media/cityImage';
import { trendTone } from '../../../domain/cityMetrics';

interface GalleryImage {
  thumbUrl: string;
}

interface Props {
  city: CityMarketData;
  wikiImages: GalleryImage[];
  wikiFallbackUrl?: string;
  onBack: () => void;
}

/**
 * The mosaic cover: the city's photo, four gallery slots from Wikimedia, the
 * name, the country and the market trend.
 */
const CityHero: React.FC<Props> = ({ city, wikiImages, wikiFallbackUrl, onBack }) => {
  const { t } = useTranslation(['exploreCities']);
  const fallbackGradient = getCityFallbackGradient(city.city);
  const galleryImages = wikiImages.slice(0, 5);
  const trend = trendTone(city.marketTrend);

  // Everything the hero can try, in order: the curated photo, the convention
  // city photo, then Wikimedia. Walked by index in `onError`, so the curated
  // photo missing doesn't skip the convention one most cities are served from.
  const heroFallbacks = [
    ...cityImageSources({ city: city.city, country: city.country, imageUrl: city.imageUrl }, { width: 1200, height: 500 }),
    wikiImages[0]?.thumbUrl ?? wikiFallbackUrl,
  ].filter((url): url is string => typeof url === 'string' && url.length > 0);

  return (
    <div className="relative overflow-hidden bg-neutral-950" style={{ height: 440 }}>
      <div
        className="absolute inset-0"
        style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gridTemplateRows: '1fr 1fr', gap: 2 }}
      >
        <div className="row-span-2 relative overflow-hidden bg-neutral-900">
          <img
            // Remounts when the leading source changes, which resets the walk.
            key={heroFallbacks[0]}
            src={heroFallbacks[0]}
            alt={city.city}
            className="absolute inset-0 w-full h-full object-cover"
            loading="eager"
            decoding="async"
            onError={(e) => {
              const el = e.target as HTMLImageElement;
              const next = Number(el.dataset.sourceIndex ?? '0') + 1;
              el.dataset.sourceIndex = String(next);
              const candidate = heroFallbacks[next];
              if (candidate) {
                el.src = candidate;
                return;
              }
              el.style.display = 'none';
              (el.parentElement as HTMLElement).style.background = fallbackGradient;
            }}
          />
        </div>

        {Array.from({ length: 4 }, (_, i) => {
          const img = galleryImages[i];
          return (
            <div key={i} className="relative overflow-hidden bg-neutral-800">
              {img ? (
                <img
                  src={img.thumbUrl}
                  alt={`${city.city} ${i + 1}`}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700"
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="absolute inset-0 opacity-60" style={{ background: fallbackGradient }} />
              )}
            </div>
          );
        })}
      </div>

      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-black/35 pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent pointer-events-none" />

      <div className="absolute top-5 left-5 z-10">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 bg-black/40 backdrop-blur-md text-white rounded-xl border border-white/20 hover:bg-black/60 active:bg-black/70 transition-colors text-sm font-medium"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          {t('dashboard.backToExplore', 'Back to Explore Cities')}
        </button>
      </div>

      {galleryImages.length > 0 && (
        <div className="absolute top-5 right-5 z-10">
          <span className="text-[10px] text-white/50 bg-black/30 backdrop-blur-sm px-2 py-1 rounded-md">
            {t('exploreCities:ui.cityDashboard.wikimediaCommons', '© Wikimedia Commons')}
          </span>
        </div>
      )}

      <div className="absolute bottom-0 left-0 right-0 z-10 px-6 sm:px-10 pb-7 pt-20">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <SoftIcon name="pin" className="w-8 h-8 drop-shadow-md flex-shrink-0" />
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight drop-shadow-md leading-none landscape:text-2xl">
                {city.city}
              </h1>
            </div>
            <p className="text-white/65 text-lg sm:text-xl font-medium tracking-wide pl-10">
              {city.country}
            </p>
          </div>
          <div className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold shadow-md backdrop-blur-sm border border-white/10 ${trend.classes}`}>
            <SoftIcon name={trend.icon} className="w-6 h-6 flex-shrink-0" />
            {t('dashboard.marketIs', 'Market is')} {t(trend.labelKey)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CityHero;
