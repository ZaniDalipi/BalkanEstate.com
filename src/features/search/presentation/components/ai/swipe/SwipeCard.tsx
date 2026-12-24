import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import type { Property } from '@/src/shared/types/models';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { swipeImages } from '../../../../domain/aiAssistant';
import SwipeCardInfo from './SwipeCardInfo';
import SwipeStamp from './SwipeStamp';

const SWIPE_THRESHOLD = 100;
const SWIPE_VELOCITY = 500;
type Dir = 'left' | 'right';

/**
 * One card of the deck. The top card can be dragged: past 100px (or flung)
 * it is swiped that way, and its photos cycle every 2.5s. It leaves the way
 * it was swiped, or `exitDir` when a button swiped it.
 */
const SwipeCard: React.FC<{ property: Property; onSwipe: (dir: Dir) => void; isTop: boolean; exitDir?: Dir }> = ({ property, onSwipe, isTop, exitDir }) => {
  const [dragDir, setDragDir] = useState<Dir | null>(null);
  const [swipeDir, setSwipeDir] = useState<Dir | null>(null);
  const [currentImgIdx, setCurrentImgIdx] = useState(0);
  const { imageUrl, images: photos } = property;
  const images = useMemo(() => swipeImages({ imageUrl, images: photos }), [imageUrl, photos]);

  useEffect(() => {
    if (!isTop || images.length <= 1) return;
    const interval = setInterval(() => setCurrentImgIdx(prev => (prev + 1) % images.length), 2500);
    return () => clearInterval(interval);
  }, [isTop, images.length]);
  useEffect(() => { setCurrentImgIdx(0); }, [property.id]);

  const handleDrag = (_: unknown, info: PanInfo) => {
    setDragDir(info.offset.x > 40 ? 'right' : info.offset.x < -40 ? 'left' : null);
  };
  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const dir: Dir | null = info.offset.x > SWIPE_THRESHOLD || info.velocity.x > SWIPE_VELOCITY ? 'right'
      : info.offset.x < -SWIPE_THRESHOLD || info.velocity.x < -SWIPE_VELOCITY ? 'left' : null;
    setDragDir(null);
    if (dir) { setSwipeDir(dir); onSwipe(dir); }
  };
  const dir = swipeDir || dragDir || exitDir;

  return (
      <motion.div
          className="absolute inset-0 rounded-2xl overflow-hidden cursor-grab active:cursor-grabbing"
          style={{
              touchAction: 'none',
              boxShadow: isTop
          ? '0 25px 60px -12px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1), inset 0 1px 0 rgba(255,255,255,0.15)'
          : '0 10px 30px -8px rgba(0,0,0,0.3)',
      }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      onDrag={isTop ? handleDrag : undefined}
      onDragEnd={isTop ? handleDragEnd : undefined}
      initial={{ scale: 0.92, opacity: 0, y: 20 }}
      animate={{ scale: isTop ? 1 : 0.94, opacity: isTop ? 1 : 0.6, y: isTop ? 0 : 12 }}
      exit={{
        x: dir === 'right' ? 500 : -500,
        opacity: 0,
        rotate: dir === 'right' ? 15 : -15,
        transition: { duration: 0.45, ease: [0.36, 0, 0.66, -0.56] },
      }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    >
      {/* Crossfade with no exit, so the card behind never shows through */}
      <AnimatePresence>
        <motion.img
          key={currentImgIdx}
          src={optimizeImageUrl(images[currentImgIdx] || property.imageUrl, { width: 800, quality: 'auto' })}
          alt={property.title || `${property.propertyType} in ${property.city}`}
          className="absolute inset-0 w-full h-full object-cover"
          draggable={false}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8 }}
        />
      </AnimatePresence>
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.4) 35%, rgba(0,0,0,0.05) 60%, transparent 100%)',
      }} />
      {images.length > 1 && (
        <div className="absolute top-4 left-4 right-4 flex gap-1.5 z-10">
          {images.map((_, i) => (
            <div key={i} className="flex-1 h-[3px] rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.15)', backdropFilter: 'blur(4px)' }}>
              <div className={`h-full rounded-full transition-all duration-500 ${i < currentImgIdx ? 'w-full bg-white/90' : i === currentImgIdx ? 'w-full bg-white' : 'w-0'}`} />
            </div>
          ))}
        </div>
      )}
      <SwipeCardInfo property={property} />
      {isTop && (
        <>
          <SwipeStamp dir="right" shown={dragDir === 'right'} />
          <SwipeStamp dir="left" shown={dragDir === 'left'} />
        </>
      )}
    </motion.div>
  );
};

export default SwipeCard;
