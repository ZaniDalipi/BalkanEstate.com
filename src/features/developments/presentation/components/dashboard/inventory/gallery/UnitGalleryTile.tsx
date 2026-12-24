import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { GripVertical, X } from 'lucide-react';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { cn } from '@/src/shared/utils/cn';
import { arrowStep } from './dragOrder';

interface UnitGalleryTileProps {
  url: string;
  index: number;
  count: number;
  /** The slot the dragged photo would land in: drawn as an empty place. */
  placeholder: boolean;
  canReorder: boolean;
  canRemove: boolean;
  disabled: boolean;
  hintId: string;
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}

const round = 'inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 sm:h-9 sm:w-9';

/**
 * One unit photo: its place in the order, a handle to drag it (or move it
 * with the arrow keys), and a remove button. With a mouse the whole tile drags.
 */
export const UnitGalleryTile: React.FC<UnitGalleryTileProps> = ({ url, index, count, placeholder, canReorder, canRemove, disabled, hintId, onPointerDown, onMove, onRemove }) => {
  const { t } = useTranslation('developments');
  const reduced = useReducedMotion();
  const n = index + 1;
  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = arrowStep(e.key);
    const to = index + step;
    if (step === 0 || to < 0 || to >= count) return;
    e.preventDefault();
    onMove(to);
  };

  return (
    <motion.li
      layout={reduced ? false : 'position'}
      transition={{ type: 'spring', stiffness: 520, damping: 40 }}
      data-drag-slot=""
      onPointerDown={onPointerDown}
      className={cn(
        'relative select-none overflow-hidden rounded-lg border border-slate-100 bg-slate-50',
        canReorder && !disabled && 'cursor-grab active:cursor-grabbing',
        placeholder && 'border-2 border-dashed border-primary/60 bg-primary/5'
      )}
    >
      <img
        src={optimizeImageUrl(url, { width: 240, height: 180, crop: 'fill' })}
        alt={t('inventory.gallery.alt', 'Unit photo {{n}}', { n })}
        loading="lazy"
        draggable={false}
        className={cn('aspect-[4/3] w-full object-cover', placeholder && 'opacity-0')}
      />
      {!placeholder && (
        <span className="pointer-events-none absolute bottom-1 right-1 rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-white">{n}</span>
      )}
      {canReorder && !placeholder && (
        <button
          type="button"
          data-drag-handle=""
          disabled={disabled}
          onKeyDown={onKeyDown}
          aria-label={t('inventory.gallery.move', 'Move photo {{n}}', { n })}
          aria-describedby={hintId}
          className={cn(round, 'absolute left-1 top-1 touch-none cursor-grab active:cursor-grabbing')}
        >
          <GripVertical className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
      {canRemove && !placeholder && (
        <button
          type="button"
          onClick={onRemove}
          disabled={disabled}
          aria-label={t('inventory.gallery.remove', 'Remove photo {{n}}', { n })}
          className={cn(round, 'absolute right-1 top-1 hover:text-red-700')}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </motion.li>
  );
};
