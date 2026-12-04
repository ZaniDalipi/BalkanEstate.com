import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyDetail, ImageKind } from '../../../../domain/agencyTypes';
import type { ImageReposition } from '../../../hooks/detail/useImageReposition';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import { useFileDrop } from '../../../hooks/detail/useFileDrop';
import HeroCoverBackground from './HeroCoverBackground';
import HeroIdentity from './HeroIdentity';
import HeroTopBar from './HeroTopBar';

interface AgencyHeroProps {
  agency: AgencyDetail;
  slug: string;
  isOwner: boolean;
  isAdmin: boolean;
  reposition: ImageReposition;
  uploading: Record<ImageKind, boolean>;
  onUploadLogo: (file: File) => Promise<void>;
  onUploadCover: (file: File) => Promise<void>;
  onSelectGradient: (presetId: string) => void;
  listingsCount: number;
  favourite: { isFavourited: boolean; isToggling: boolean; onToggle: () => void };
}

/**
 * The banner: cover image or gradient (admins drop a new cover onto it), the
 * navigation, and the agency's identity. While an image is repositioned the
 * rest of the banner is dimmed.
 */
const AgencyHero: React.FC<AgencyHeroProps> = props => {
  const { agency, isOwner, isAdmin, reposition, uploading } = props;
  const t = useAgencyT();
  const drop = useFileDrop(props.onUploadCover, isAdmin);
  const moving = reposition.active.cover || reposition.active.logo;

  return (
    <div
      ref={reposition.frames.cover}
      className={`relative flex-shrink-0 ${moving ? 'select-none' : ''}`}
      style={moving ? { touchAction: 'none' } : undefined}
      {...drop.handlers}
    >
      {drop.active && (
        <div className="absolute inset-0 z-[60] bg-primary/30 backdrop-blur-sm border-4 border-dashed border-white/70 flex items-center justify-center pointer-events-none">
          <div className="bg-white/95 backdrop-blur-xl px-8 py-5 rounded-2xl shadow-2xl text-center">
            <SoftIcon name="photo" className="w-12 h-12 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-800">{t('banner.dropCoverImage', 'Drop to upload cover image')}</p>
            <p className="text-xs text-slate-500 mt-1">{t('banner.maxSize', 'Max 5MB, images only')}</p>
          </div>
        </div>
      )}
      {uploading.cover && (
        <div className="absolute bottom-0 left-0 right-0 z-[55] pointer-events-none">
          <div className="h-1 bg-white/20">
            <div className="h-full bg-primary animate-pulse rounded-full" style={{ width: '70%' }} />
          </div>
        </div>
      )}
      <HeroCoverBackground agency={agency} reposition={reposition} />
      <HeroTopBar
        agency={agency}
        slug={props.slug}
        dimmed={reposition.active.cover}
        customize={isAdmin ? {
          agency, uploading,
          onUploadCover: props.onUploadCover,
          onUploadLogo: props.onUploadLogo,
          onReposition: reposition.start,
          onSelectGradient: props.onSelectGradient,
        } : null}
      />
      <HeroIdentity
        agency={agency}
        dimmed={reposition.active.cover}
        logo={{ agency, reposition, canUpload: isOwner, uploading: uploading.logo, onUpload: props.onUploadLogo }}
        share={{
          listingsCount: props.listingsCount,
          isFavourited: props.favourite.isFavourited,
          isToggling: props.favourite.isToggling,
          onToggleFavourite: props.favourite.onToggle,
        }}
      />
    </div>
  );
};

export default AgencyHero;
