import React from 'react';
import { useTranslation } from 'react-i18next';
import type { CityMarketData } from '@/src/shared/types';
import { SoftIcon } from '@/src/shared/illustrations';
import { getCityFallbackGradient } from '@/src/infrastructure/media/mediaConfig';
import { trendTone } from '../../../domain/cityMetrics';
import { useCityCardImage } from '../../hooks/useCityCardImage';
import SaveCityButton from '../SaveCityButton';

interface Props {
  city: CityMarketData;
  isSaved: boolean;
  canSave: boolean;
  isSavePending: boolean;
  onToggleSave: () => void;
}

/** The photo (with its fallback chain), name, trend, follow button and activity chips. */
const CityCardHeader: React.FC<Props> = ({ city, isSaved, canSave, isSavePending, onToggleSave }) => {
  const { t } = useTranslation(['exploreCities']);
  const image = useCityCardImage(city);
  const trend = trendTone(city.marketTrend);

  return (
    <div className="relative h-36 overflow-hidden">
      {image.src && (
        <img
          src={image.src}
          alt={city.city}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 "
          onError={image.onError}
          loading="lazy"
          decoding="async"
        />
      )}
      {image.wikiImage && (
        <img
          src={image.wikiImage}
          alt={city.city}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 "
          loading="lazy"
          decoding="async"
        />
      )}
      {image.showGradient && (
        <div className="absolute inset-0" style={{ background: getCityFallbackGradient(city.city) }} />
      )}

      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/30 to-black/60" />

      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <SoftIcon name="pin" className="w-5 h-5 flex-shrink-0" />
            <h3 className="text-lg font-bold text-white group-hover:text-primary-light transition-colors truncate">
              {city.city}
            </h3>
          </div>
          <p className="text-xs text-white/80 ml-5.5">{city.country}</p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <div className={`px-2.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1 shadow-lg ${trend.classes}`}>
            <SoftIcon name={trend.icon} className="w-4 h-4 flex-shrink-0" />
            {t(trend.labelKey)}
          </div>
          <SaveCityButton cityName={city.city} isSaved={isSaved} canSave={canSave} isPending={isSavePending} onToggle={onToggleSave} />
        </div>
      </div>

      <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2">
        <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2.5 py-1">
          <SoftIcon name="home" className="w-4 h-4" />
          <span className="text-xs font-medium text-white/90">{city.listingsCount} {t('footer.listings')}</span>
        </div>
        <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-2.5 py-1">
          <SoftIcon name="calendar" className="w-4 h-4" />
          <span className="text-xs font-medium text-white/90">{city.soldLastMonth} {t('footer.soldPerMonth')}</span>
        </div>
      </div>
    </div>
  );
};

export default CityCardHeader;
