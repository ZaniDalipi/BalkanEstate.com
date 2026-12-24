import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { imageSrcSet, optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { useScrollParent } from './useScrollParent';

interface StoryPhotoProps {
  url: string;
  /** A card laid over the photo's lower corner. */
  badge?: React.ReactNode;
}

/** A tall photo that drifts slightly slower than the page as it scrolls by; still with reduced motion. */
export const StoryPhoto: React.FC<StoryPhotoProps> = ({ url, badge }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const container = useScrollParent(ref);
  const { scrollYProgress } = useScroll({ target: ref, container, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['-7%', '7%']);

  return (
    <div className="relative">
      <div ref={ref} className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-slate-100 shadow-[0_30px_60px_-30px_rgba(15,23,42,0.45)]">
        <motion.img
          src={optimizeImageUrl(url, { width: 960 })}
          srcSet={imageSrcSet(url, [480, 800, 1280])}
          sizes="(min-width: 1024px) 40vw, 100vw"
          alt=""
          loading="lazy"
          decoding="async"
          style={{ y }}
          className="absolute inset-0 h-full w-full scale-[1.16] object-cover"
        />
      </div>
      {badge && <div className="absolute -bottom-6 left-4 right-4 sm:right-auto sm:-left-6 sm:max-w-[17rem]">{badge}</div>}
    </div>
  );
};
