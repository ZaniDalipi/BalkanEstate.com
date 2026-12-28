import React, { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, SunMoon } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { Scene } from '../../../types';
import { DEFAULT_SCENE_LIGHT, LIGHT_NAMES, SCENE_LIGHTS, sameShape, type SceneLight } from '../../domain/timeOfDay';
import { useLightUpload } from '../hooks/useLightUpload';
import { LightTile } from './LightTile';

interface SceneLightsPanelProps {
  developmentId: string;
  scene: Scene;
}

/**
 * "Times of day" of a view in the owner's editor: the same shot in daylight,
 * at golden hour, at blue hour and at night. With two or more, visitors get a
 * slider that lets the day pass over the building.
 */
export const SceneLightsPanel: React.FC<SceneLightsPanelProps> = ({ developmentId, scene }) => {
  const { t } = useTranslation('developments');
  const id = useId();
  const [open, setOpen] = useState(false);
  const { upload, remove, setMain, busy, working, error } = useLightUpload(developmentId, scene);
  const main = scene.light ?? DEFAULT_SCENE_LIGHT;
  const images = scene.lightImages ?? [];
  const nameOf = (l: SceneLight) => t(`explorer.time.${l}`, LIGHT_NAMES[l]);
  const size = { width: scene.imageWidth, height: scene.imageHeight };

  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        className="flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-medium text-slate-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <SunMoon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        {t('editor.lights.title', 'Times of day')}
        <span className="text-xs font-normal text-slate-500">{t('editor.lights.count', '{{n}} of {{max}}', { n: images.length + 1, max: SCENE_LIGHTS.length })}</span>
        <ChevronDown className={cn('ml-auto h-4 w-4 text-slate-500 transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
      </button>
      {open && (
        <div id={`${id}-panel`} className="space-y-3 border-t border-slate-200 p-3">
          <p className="text-sm text-slate-600">
            {t('editor.lights.help', 'Add the same shot at other times of day, for example at night with the lights on. Visitors slide from one to the other. Keep the camera and the crop exactly the same; you can make the other versions from this picture with an image generator.')}
          </p>
          <div>
            <label htmlFor={`${id}-main`} className="mb-1 block text-xs font-medium text-slate-600">{t('editor.lights.mainLabel', 'The picture of this view shows')}</label>
            <select
              id={`${id}-main`}
              value={main}
              disabled={busy}
              onChange={(e) => void setMain(e.target.value as SceneLight)}
              className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50 sm:w-64"
            >
              {SCENE_LIGHTS.map((l) => (
                <option key={l} value={l} disabled={l !== main && images.some((i) => i.light === l)}>{nameOf(l)}</option>
              ))}
            </select>
            {error?.light === 'main' && <p role="alert" className="mt-1 text-sm text-red-600">{error.text}</p>}
          </div>
          <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
            {SCENE_LIGHTS.map((l) => {
              const image = images.find((i) => i.light === l);
              return (
                <LightTile
                  key={l}
                  name={nameOf(l)}
                  url={l === main ? scene.imageUrl : image?.url}
                  main={l === main}
                  working={working === l}
                  disabled={busy}
                  mismatched={l !== main && !!image && !sameShape(size, image)}
                  error={error?.light === l ? error.text : undefined}
                  onPick={(file) => void upload(l, file)}
                  onRemove={() => void remove(l)}
                />
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
};
