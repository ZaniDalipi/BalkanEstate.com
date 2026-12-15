import { useEffect, useRef, useState } from 'react';
import type React from 'react';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { updateAgency } from '../../../data/agencyApi';
import type { AgencyDetail, ImageKind, ImagePosition } from '../../../domain/agencyTypes';
import type { AgencyPatch } from './useAgencyPageData';
import { useAgencyT } from './useAgencyT';

const CENTER = 50;
const positionOf = (p?: ImagePosition): ImagePosition => ({ x: p?.x ?? CENTER, y: p?.y ?? CENTER });
const clamp = (n: number) => Math.max(0, Math.min(100, n));
const pointOf = (e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent) =>
  'touches' in e ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : { x: e.clientX, y: e.clientY };

/**
 * Dragging the cover or the logo inside its frame to choose the visible part
 * (the CSS object-position), then saving or cancelling that choice.
 */
export const useImageReposition = (agency: AgencyDetail, patch: AgencyPatch) => {
  const t = useAgencyT();
  const { success, error } = useNotification();
  const [active, setActive] = useState<Record<ImageKind, boolean>>({ cover: false, logo: false });
  const [pos, setPos] = useState<Record<ImageKind, ImagePosition>>({
    cover: positionOf(agency.coverPosition), logo: positionOf(agency.logoPosition),
  });
  const frames = { cover: useRef<HTMLDivElement>(null), logo: useRef<HTMLDivElement>(null) };
  // The latest position, for the document listeners and the save.
  const posRef = useRef(pos);
  useEffect(() => { posRef.current = pos; });

  // A reloaded agency moves the images, unless one is being repositioned.
  const { x: coverX, y: coverY } = positionOf(agency.coverPosition);
  const { x: logoX, y: logoY } = positionOf(agency.logoPosition);
  useEffect(() => { if (!active.cover) setPos(p => ({ ...p, cover: { x: coverX, y: coverY } })); }, [coverX, coverY, active.cover]);
  useEffect(() => { if (!active.logo) setPos(p => ({ ...p, logo: { x: logoX, y: logoY } })); }, [logoX, logoY, active.logo]);

  const startDrag = (e: React.MouseEvent | React.TouchEvent, kind: ImageKind) => {
    e.preventDefault();
    e.stopPropagation();
    const start = pointOf(e);
    const from = posRef.current[kind];
    const frame = frames[kind];

    const move = (ev: MouseEvent | TouchEvent) => {
      if (!frame.current) return;
      ev.preventDefault();
      const now = pointOf(ev);
      const rect = frame.current.getBoundingClientRect();
      // Dragging right moves the object-position left (reveals the right side).
      const x = clamp(from.x - ((now.x - start.x) / rect.width) * 100);
      const y = clamp(from.y - ((now.y - start.y) / rect.height) * 100);
      setPos(p => ({ ...p, [kind]: { x, y } }));
    };
    const up = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      document.removeEventListener('touchmove', move);
      document.removeEventListener('touchend', up);
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('touchend', up);
  };

  const finish = async (kind: ImageKind) => {
    const chosen = { ...posRef.current[kind] };
    const field = kind === 'cover' ? 'coverPosition' : 'logoPosition';
    const previous = agency[field];
    setActive(a => ({ ...a, [kind]: false }));
    patch(a => ({ ...a, [field]: chosen }));
    try {
      await updateAgency(agency._id, { [field]: chosen });
      await success(t('agencies:ui.agencyDetailPage.positionSaved', 'Position Saved'), `${kind === 'cover' ? 'Cover' : 'Logo'} position updated successfully`);
    } catch {
      patch(a => ({ ...a, [field]: previous }));
      setPos(p => ({ ...p, [kind]: positionOf(previous) }));
      await error('Error', t('agencies:ui.agencyDetailPage.failedToSaveImagePosition', 'Failed to save image position'));
    }
  };

  const cancel = (kind: ImageKind) => {
    setPos(p => ({ ...p, [kind]: positionOf(kind === 'cover' ? agency.coverPosition : agency.logoPosition) }));
    setActive(a => ({ ...a, [kind]: false }));
  };

  return { active, pos, frames, start: (kind: ImageKind) => setActive(a => ({ ...a, [kind]: true })), startDrag, finish, cancel };
};

export type ImageReposition = ReturnType<typeof useImageReposition>;
