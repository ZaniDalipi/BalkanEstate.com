import React, { useEffect, useState } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import { cn } from '@/src/lib/utils';
import { preloadViewPicture, viewPictureSources } from '../../../components/public/explorer/orbit/viewSources';
import { stopOpacity, type LightStop } from '../../domain/timeOfDay';

export interface LightLayersProps {
  stops: LightStop[];
  time: MotionValue<number>;
  /** Told when a picture has arrived, or could not be loaded. */
  onPicture?: (url: string, ok: boolean) => void;
  /** Copies in the soft backdrop: a small size is enough. */
  small?: boolean;
  className?: string;
}

const Layer: React.FC<Omit<LightLayersProps, 'small'> & { index: number; sources: React.ImgHTMLAttributes<HTMLImageElement> }> = ({ stops, index, time, onPicture, className, sources }) => {
  const opacity = useTransform(time, (now) => stopOpacity(stops, index, now));
  const { url } = stops[index];
  return (
    <motion.img
      {...(sources as object)}
      alt=""
      aria-hidden="true"
      draggable={false}
      onLoad={() => onPicture?.(url, true)}
      onError={() => onPicture?.(url, false)}
      style={{ opacity }}
      className={cn('pointer-events-none absolute inset-0 h-full w-full object-fill', className)}
      data-testid={`light-${stops[index].light}`}
    />
  );
};

/**
 * The view's other times of day, laid over its own picture and mixed by
 * `time`. They are fetched only after the view's own picture, so that one
 * never waits for them. The view's own picture takes a layer too when an
 * earlier time of day lies under it.
 */
export const LightLayers: React.FC<LightLayersProps> = ({ stops, time, onPicture, small, className }) => {
  const main = stops.find((s) => s.main)?.url;
  const [started, setStarted] = useState<string>();
  const several = stops.length > 1;
  useEffect(() => {
    if (!main || !several) return undefined;
    let gone = false;
    void preloadViewPicture(main).then(() => !gone && setStarted(main));
    return () => {
      gone = true;
    };
  }, [main, several]);

  if (!several || started !== main) return null;
  return (
    <>
      {stops.map((s, i) => {
        if (s.main && i === 0) return null;
        const { src, srcSet, sizes } = viewPictureSources(s.url, small ? 640 : undefined);
        return <Layer key={s.url} stops={stops} index={i} time={time} onPicture={onPicture} className={className} sources={{ src, srcSet, sizes }} />;
      })}
    </>
  );
};
