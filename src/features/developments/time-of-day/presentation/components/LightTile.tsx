import React from 'react';
import { useTranslation } from 'react-i18next';
import { ImageUp, Trash2 } from 'lucide-react';
import { optimizeImageUrl } from '@/config/mediaConfig';
import { cn } from '@/src/lib/utils';
import { Shimmer } from '../../../components/shared/Shimmer';
import { ACCEPTED_IMAGE_TYPES } from '../../../components/scene/editor/imageFile';

interface LightTileProps {
  name: string;
  url?: string;
  /** The view's own picture: it is changed with "Replace image", not here. */
  main: boolean;
  /** Being uploaded or removed. */
  working: boolean;
  disabled: boolean;
  /** Its shape no longer matches the view's own picture, so visitors don't get it. */
  mismatched: boolean;
  error?: string;
  onPick: (file: File | undefined) => void;
  onRemove: () => void;
}

const ACTION =
  'inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-700 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

/** One time of day of a view: its picture, or the place to add it. */
export const LightTile: React.FC<LightTileProps> = ({ name, url, main, working, disabled, mismatched, error, onPick, onRemove }) => {
  const { t } = useTranslation('developments');
  const pick = url ? t('editor.lights.replace', 'Replace') : t('editor.lights.add', 'Add picture');
  return (
    <li className="flex flex-col gap-2 rounded-xl border border-slate-200 p-2" aria-busy={working}>
      <div className="relative aspect-video overflow-hidden rounded-lg bg-slate-100">
        {working ? <Shimmer className="h-full w-full rounded-none" /> : url && <img src={optimizeImageUrl(url, { width: 320 })} alt="" loading="lazy" className="h-full w-full object-cover" />}
      </div>
      <p className="text-sm font-medium text-slate-900">{name}</p>
      {main ? (
        <p className="text-xs text-slate-500">{t('editor.lights.isMain', 'The picture of this view')}</p>
      ) : (
        <div className="flex gap-1.5">
          <label className={cn(ACTION, 'flex-1 cursor-pointer', disabled && 'pointer-events-none opacity-40')}>
            <ImageUp className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pick}</span>
            <span className="sr-only">: {name}</span>
            <input
              type="file"
              accept={ACCEPTED_IMAGE_TYPES.join(',')}
              className="sr-only"
              disabled={disabled}
              onChange={(e) => {
                onPick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          {url && (
            <button type="button" onClick={onRemove} disabled={disabled} aria-label={`${t('editor.lights.remove', 'Remove picture')}: ${name}`} className={cn(ACTION, 'min-w-[44px] text-red-600 disabled:opacity-40')}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
      {mismatched && !error && (
        <p className="text-xs text-amber-700">{t('editor.lights.mismatch', 'Not shown to visitors: its shape no longer matches the picture of this view. Replace it.')}</p>
      )}
      {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    </li>
  );
};
