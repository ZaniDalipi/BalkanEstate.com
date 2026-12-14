import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon, type SoftIconName } from '@/src/shared/illustrations';
import { optimizeImageUrl, imageSrcSet } from '@/config/mediaConfig';
import { notLiveStatus } from '../../../../domain/analyticsFormat';

const MEDALS: SoftIconName[] = ['medal1', 'medal2', 'medal3'];

const STATUS_STYLES: Record<string, string> = {
  pending: 'bg-amber-500/90 text-white',
  sold: 'bg-neutral-800/80 text-white',
  rented: 'bg-blue-500/90 text-white',
  draft: 'bg-neutral-400/90 text-white',
};

interface RowPhotoProps {
  imageUrl?: string;
  rank: number;
  status?: string;
}

/** The listing photo with its rank (a medal for the top 3) and a badge when it is not live. */
const RowPhoto: React.FC<RowPhotoProps> = ({ imageUrl, rank, status: rawStatus }) => {
  const { t } = useTranslation(['analytics']);
  const [imageFailed, setImageFailed] = useState(false);
  const imageSrc = imageFailed ? '' : optimizeImageUrl(imageUrl, { width: 320, height: 240 });
  const status = notLiveStatus(rawStatus);
  return (
    <div className="relative flex-shrink-0 w-20 h-16 sm:w-28 sm:h-20 rounded-lg overflow-hidden bg-neutral-100">
      {imageSrc ? (
        <img
          src={imageSrc}
          srcSet={imageSrcSet(imageUrl, [320, 480]) || undefined}
          sizes="112px"
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImageFailed(true)}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-neutral-100 to-neutral-200">
          <SoftIcon name="photo" className="h-8 w-8 opacity-70" />
        </div>
      )}
      {rank <= 3 ? (
        <SoftIcon name={MEDALS[rank - 1]} className="absolute top-0.5 left-0.5 w-7 h-7 drop-shadow-sm" />
      ) : (
        <span className="absolute top-1 left-1 min-w-[22px] h-[22px] px-1 rounded-full flex items-center justify-center text-[11px] font-bold shadow-sm bg-white/90 text-neutral-600">
          {rank}
        </span>
      )}
      {status && (
        <span
          className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wide ${STATUS_STYLES[status]}`}
        >
          {t(`analytics:properties.${status}`, { defaultValue: status })}
        </span>
      )}
    </div>
  );
};

export default RowPhoto;
