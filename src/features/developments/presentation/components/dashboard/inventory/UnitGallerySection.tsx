import React, { useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { useNotification } from '@/src/shared/hooks/useNotification';
import { useUnitAdmin } from '../../../hooks/useUnitAdmin';
import type { DashboardUnit, UnitImage } from '../../../../domain/types';
import { GALLERY_MAX_TOTAL, checkGalleryFiles, type GalleryFileProblem } from './galleryFiles';
import { useApiErrorText } from '../../../hooks/useApiErrorText';
import { UnitPhotoSpotsButton } from './UnitPhotoSpotsButton';
import { GalleryAddButton } from './GalleryAddButton';
import { usePlacePhotosFlow } from './usePlacePhotosFlow';
import { UnitGalleryGrid } from './gallery/UnitGalleryGrid';
import { useUnitGalleryOrder } from './gallery/useUnitGalleryOrder';

interface UnitGallerySectionProps {
  developmentId: string;
  unitId: string;
  gallery: UnitImage[];
  /** `media.upload` */
  canUpload: boolean;
  /** `unit.manage` */
  canRemove: boolean;
  /** The unit as the server returned it after a change. */
  onUnit: (unit: DashboardUnit) => void;
  /**
   * Present once the unit has a floor plan, saved or just picked: photos can
   * then be placed on it. Resolves the plan's URL, uploading a picked one first.
   */
  preparePlan?: () => Promise<string | null>;
}

/**
 * A unit's photo gallery: thumbnails to put in order by dragging, each with
 * a remove button, a multi-file "Add photos" picker, and placing photos on
 * the floor plan. All act immediately (separate from Save).
 */
export const UnitGallerySection: React.FC<UnitGallerySectionProps> = ({ developmentId, unitId, gallery, canUpload, canRemove, onUnit, preparePlan }) => {
  const { t } = useTranslation('developments');
  const apiText = useApiErrorText();
  const inputId = useId();
  const { confirm } = useConfirmation();
  const notify = useNotification();
  const { addGalleryImages, isUploadingGallery, removeGalleryImage, isRemovingGalleryImage } = useUnitAdmin(developmentId);
  const [error, setError] = useState<string | null>(null);
  const remaining = Math.max(0, GALLERY_MAX_TOTAL - gallery.length);
  const order = useUnitGalleryOrder(developmentId, unitId, gallery, onUnit);
  const busy = isUploadingGallery || isRemovingGalleryImage || order.saving;
  const picker = useRef<HTMLInputElement>(null);
  const placing = usePlacePhotosFlow({
    photoCount: gallery.length,
    preparePlan: preparePlan ?? (async () => null),
    pickPhotos: () => picker.current?.click(),
    onError: (err) => setError(apiText.text(err)),
  });

  const problemText = (p: GalleryFileProblem) =>
    ({
      type: t('inventory.gallery.badType', 'Use JPG, PNG, WebP or AVIF images.'),
      size: t('inventory.gallery.tooLarge', 'Each image must be 10 MB or smaller.'),
      batch: t('inventory.gallery.tooMany', 'Add at most 10 photos at a time.'),
      full: t('inventory.gallery.full', 'A unit can have at most {{max}} photos. {{remaining}} more can be added.', { max: GALLERY_MAX_TOTAL, remaining }),
    })[p];

  const onPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    const problem = checkGalleryFiles(files, gallery.length);
    if (problem) {
      placing.forget();
      return setError(problemText(problem));
    }
    setError(null);
    try {
      const { unit } = await addGalleryImages({ unitId, files });
      onUnit(unit);
      placing.photosAdded();
      void notify.success(t('inventory.gallery.addedTitle', 'Photos added'), t('inventory.gallery.added', 'Photos added to the gallery: {{n}}.', { n: files.length }));
    } catch (err) {
      placing.forget();
      setError(apiText.text(err));
    }
  };

  const onRemove = async (index: number) => {
    const ok = await confirm({
      title: t('inventory.gallery.removeTitle', 'Remove this photo?'),
      message: t('inventory.gallery.removeMessage', 'The photo is removed from the unit gallery and the explorer.'),
      confirmLabel: t('inventory.gallery.removeConfirm', 'Remove photo'),
      cancelLabel: t('wizard.cancel', 'Cancel'),
      type: 'danger',
    });
    if (!ok) return;
    setError(null);
    try {
      const { unit } = await removeGalleryImage({ unitId, index });
      onUnit(unit);
    } catch (err) {
      setError(apiText.text(err));
    }
  };

  return (
    <section aria-labelledby={`${inputId}-heading`} className="rounded-xl border border-slate-200 p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h3 id={`${inputId}-heading`} className="text-sm font-semibold text-slate-900">{t('inventory.gallery.title', 'Photos')}</h3>
        <p className="text-xs text-slate-500">
          {t('inventory.gallery.remaining', '{{used}} of {{max}} · {{remaining}} remaining', { used: gallery.length, max: GALLERY_MAX_TOTAL, remaining })}
        </p>
      </div>
      {gallery.length === 0 ? (
        <p className="mb-2 text-sm text-slate-500">{t('inventory.gallery.none', 'No photos yet.')}</p>
      ) : (
        <UnitGalleryGrid
          photos={order.photos}
          canReorder={canUpload && gallery.length > 1}
          canRemove={canRemove}
          disabled={busy}
          saving={order.saving}
          onReorder={order.save}
          onRemove={onRemove}
        />
      )}
      {canUpload && (
        <GalleryAddButton ref={picker} busy={busy} full={remaining === 0} uploading={isUploadingGallery} onPick={onPick} onOpen={placing.forget} />
      )}
      {canUpload && preparePlan && (
        <div className="mt-3">
          <UnitPhotoSpotsButton
            developmentId={developmentId}
            unitId={unitId}
            gallery={gallery}
            planUrl={placing.planUrl}
            onStart={placing.start}
            onClose={placing.close}
            disabled={busy || (gallery.length === 0 && remaining === 0)}
            preparing={placing.preparing}
            onUnit={onUnit}
            onError={setError}
          />
        </div>
      )}
      {(error || order.error) && <p role="alert" className="mt-2 text-sm text-red-600">{error ?? apiText.text(order.error)}</p>}
    </section>
  );
};
