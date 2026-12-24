import React, { useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { optimizeImageUrl } from '@/src/infrastructure/media/mediaConfig';
import { movePhoto } from '../../../../../domain/residencePhotos';
import type { UnitImage } from '../../../../../domain/types';
import { useGalleryDrag } from './useGalleryDrag';
import { UnitGalleryTile } from './UnitGalleryTile';

interface UnitGalleryGridProps {
  photos: UnitImage[];
  canReorder: boolean;
  canRemove: boolean;
  disabled: boolean;
  saving: boolean;
  /** Save a new order; resolves whether it was saved. */
  onReorder: (urls: string[]) => Promise<boolean>;
  onRemove: (index: number) => void;
}

/**
 * The unit's photos as a grid that can be put in order: drag a photo (by its
 * handle on touch screens) or move it with the arrow keys. The first photo
 * leads the unit on the residence page.
 */
export const UnitGalleryGrid: React.FC<UnitGalleryGridProps> = ({ photos, canReorder, canRemove, disabled, saving, onReorder, onRemove }) => {
  const { t } = useTranslation('developments');
  const hintId = useId();
  const [announcement, setAnnouncement] = useState('');
  const urls = photos.map((p) => p.url);
  const reorder = (next: string[], moved: string) => {
    const to = next.indexOf(moved) + 1;
    void onReorder(next).then((ok) => ok && setAnnouncement(t('inventory.gallery.moved', 'Photo moved to position {{to}} of {{count}}.', { to, count: next.length })));
  };
  const { listRef, drag, order, onPointerDown, onClickCapture } = useGalleryDrag(urls, (next, from) => reorder(next, urls[from]), canReorder && !disabled);
  const dragged = drag?.url;

  return (
    <>
      {canReorder && (
        <p id={hintId} className="mb-2 text-xs text-slate-500">
          {t('inventory.gallery.reorderHint', 'Drag photos to change their order, or use a photo’s handle with the arrow keys. The first photo leads.')}
        </p>
      )}
      <ul ref={listRef} onClickCapture={onClickCapture} className={`mb-2 grid grid-cols-3 gap-2 sm:grid-cols-4 ${saving ? 'opacity-70' : ''}`} aria-busy={saving}>
        {order.map((url, i) => (
          <UnitGalleryTile
            key={url}
            url={url}
            index={i}
            count={order.length}
            placeholder={url === dragged}
            canReorder={canReorder}
            canRemove={canRemove}
            disabled={disabled}
            hintId={hintId}
            onPointerDown={onPointerDown(urls.indexOf(url))}
            onMove={(to) => reorder(movePhoto(urls, i, to), url)}
            onRemove={() => onRemove(urls.indexOf(url))}
          />
        ))}
      </ul>
      <p className="sr-only" aria-live="polite">{saving ? t('inventory.gallery.savingOrder', 'Saving the new order…') : announcement}</p>
      {drag &&
        createPortal(
          <img
            src={optimizeImageUrl(drag.url, { width: 240, height: 180, crop: 'fill' })}
            alt=""
            aria-hidden="true"
            style={{ left: drag.x, top: drag.y, width: drag.width, height: drag.height }}
            className="pointer-events-none fixed z-[100] rounded-lg object-cover shadow-lg ring-2 ring-primary"
          />,
          document.body
        )}
    </>
  );
};
