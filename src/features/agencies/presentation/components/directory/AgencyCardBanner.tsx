import React from 'react';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { SoftIcon } from '@/src/shared/illustrations';
import type { Agency } from '@/src/shared/types';
import { presetGradientCss } from '../../../domain/agencyGradient';
import { calcAgencyScore } from '../../../domain/agencyScoring';

const RANKS = [
  { css: 'linear-gradient(135deg, #fbbf24, #d97706)', medal: 'medal1' },
  { css: 'linear-gradient(135deg, #cbd5e1, #64748b)', medal: 'medal2' },
  { css: 'linear-gradient(135deg, #fb923c, #ea580c)', medal: 'medal3' },
] as const;
const UNRANKED = { css: 'linear-gradient(135deg, #1e293b, #0f172a, #1e1b4b)', medal: null };

/** The top of an agency card: cover, score, rank, and quick contact on hover. */
const AgencyCardBanner: React.FC<{ agency: Agency; index: number }> = ({ agency, index }) => {
  const { t } = useTranslation('agents');
  const rankStyle = RANKS[index] ?? UNRANKED;
  const score = calcAgencyScore(agency);

  return (
  <div
    className="h-24 sm:h-28 relative overflow-hidden"
    style={!agency.coverImage ? { backgroundImage: presetGradientCss(agency.coverGradient) || rankStyle.css } : undefined}
  >
    {agency.coverImage && (
      <img
        src={optimizeImageUrl(agency.coverImage, { width: 640 }) || agency.coverImage}
        alt={`${agency.name} banner`}
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500"
        loading="lazy"
        draggable={false}
      />
    )}
    {agency.coverImage && (
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/10 to-transparent" />
    )}
    {!agency.coverImage && (
      <div className="absolute inset-0 opacity-10">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <pattern id={`grid-${agency._id}`} width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
          </pattern>
          <rect width="100%" height="100%" fill={`url(#grid-${agency._id})`}/>
        </svg>
      </div>
    )}

    {/* Score badge — top left */}
    <div className="absolute top-3 left-3 flex items-center gap-1 px-2 py-1 bg-black/40 backdrop-blur-sm rounded-lg border border-white/20">
      <span className="text-white text-xs font-bold">{score} pts</span>
    </div>

    {/* Rank badge — top right */}
    {index < 10 && (
      <div className="absolute top-3 right-3 px-2.5 py-1 bg-white/20 backdrop-blur-sm rounded-lg text-white text-xs font-bold flex items-center gap-1 border border-white/30">
        {rankStyle.medal && <SoftIcon name={rankStyle.medal} className="w-4 h-4" />}
        <span>#{index + 1}</span>
      </div>
    )}

    {/* Featured badge replaces score if featured */}
    {agency.isFeatured && (
      <div className="absolute top-3 left-3 px-2.5 py-1 bg-amber-500 rounded-lg text-white text-xs font-bold flex items-center gap-1 shadow-lg">
        <span>{t('agencies.featured')}</span>
      </div>
    )}

    {/* Hover quick-contact overlay */}
    <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 p-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300">
      {agency.phone && (
        <a
          href={`tel:${agency.phone}`}
          onClick={(e) => e.stopPropagation()}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-primary hover:text-white transition-all shadow-md "
          aria-label={t('agencies.call')}
        >
          <SoftIcon name="phone" className="w-6 h-6" />
        </a>
      )}
      {agency.email && (
        <a
          href={`mailto:${agency.email}`}
          onClick={(e) => e.stopPropagation()}
          className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-primary hover:text-white transition-all shadow-md "
          aria-label={t('agencies.email')}
        >
          <SoftIcon name="envelope" className="w-6 h-6" />
        </a>
      )}
    </div>
  </div>
  );
};

export default AgencyCardBanner;
