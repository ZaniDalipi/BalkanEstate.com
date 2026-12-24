import React, { useEffect, useState } from 'react';
import { SocialShare } from '@/src/shared/components/marketing/SocialShare';
import type { AgencyDetail } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

interface ShareFavouriteActionsProps {
  agency: AgencyDetail;
  listingsCount: number;
  isFavourited: boolean;
  isToggling: boolean;
  onToggleFavourite: () => void;
}

/** Save the agency, and share it (the device's share sheet, else a row of share links). */
const ShareFavouriteActions: React.FC<ShareFavouriteActionsProps> = ({ agency, listingsCount, isFavourited, isToggling, onToggleFavourite }) => {
  const t = useAgencyT();
  const [showLinks, setShowLinks] = useState(false);

  useEffect(() => {
    if (!showLinks) return;
    const close = () => setShowLinks(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [showLinks]);

  const share = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({
        title: agency.name,
        text: agency.description || `${agency.name} - Real Estate Agency`,
        url: window.location.href,
      }).catch(() => undefined);
    } else {
      setShowLinks(!showLinks);
    }
  };

  return (
    <div className="mt-4 flex items-center gap-3">
      <button
        onClick={onToggleFavourite}
        disabled={isToggling}
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-md border transition-all duration-300 text-sm font-medium ${
          isFavourited ? 'bg-red-500/90 border-red-400/50 text-white' : 'bg-white/10 border-white/20 text-white/90 hover:bg-white/20'
        }`}
        aria-label={isFavourited ? t('common:removeFromFavorites') : t('common:addToFavorites')}
        aria-pressed={isFavourited}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg" className={`w-4 h-4 ${isFavourited ? 'fill-current' : ''}`}
          fill={isFavourited ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={isFavourited ? 0 : 1.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        {isFavourited ? t('common:saved') : t('common:save')}
      </button>

      <div className="relative">
        <button
          onClick={share}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-md text-white/90 text-sm font-medium rounded-full border border-white/20 hover:bg-white/20 transition-all duration-300"
          aria-label={t('common:share')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.863a2.25 2.25 0 103.935-2.186 2.25 2.25 0 00-3.935 2.186z" />
          </svg>
          {t('common:share')}
        </button>
        {showLinks && (
          <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50">
            <SocialShare
              url={typeof window !== 'undefined' ? window.location.href : ''}
              title={`${agency.name} - Real Estate Agency`}
              description={agency.description || `${agency.totalAgents} agents, ${listingsCount} listings`}
              variant="icons"
              platforms={['facebook', 'twitter', 'whatsapp', 'linkedin', 'email', 'copy']}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ShareFavouriteActions;
