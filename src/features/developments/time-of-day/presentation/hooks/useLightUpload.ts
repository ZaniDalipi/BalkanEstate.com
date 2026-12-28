import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useConfirmation } from '@/src/shared/hooks/useConfirmation';
import { checkImageFile, readImageDimensions } from '../../../components/scene/editor/imageFile';
import { useApiErrorText } from '../../../hooks/useApiErrorText';
import type { Scene } from '../../../types';
import { sameShape, type SceneLight } from '../../domain/timeOfDay';
import { useSceneLights } from './useSceneLights';

/** Uploading and removing a view's times of day, with the reason beside the picture it concerns. */
export function useLightUpload(developmentId: string, scene: Scene) {
  const { t } = useTranslation('developments');
  const apiText = useApiErrorText();
  const { confirm } = useConfirmation();
  const lights = useSceneLights(developmentId, scene.id);
  const [error, setError] = useState<{ light: SceneLight | 'main'; text: string } | null>(null);

  const run = async (light: SceneLight | 'main', action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
    } catch (err) {
      setError({ light, text: apiText.text(err) });
    }
  };

  const problemOf = async (file: File): Promise<string | null> => {
    const problem = checkImageFile(file);
    if (problem === 'type') return t('editor.image.badType', 'Use a JPG, PNG, WebP or AVIF image.');
    if (problem === 'size') return t('editor.image.tooLarge', 'The image is larger than 10 MB.');
    const size = await readImageDimensions(file);
    const main = { width: scene.imageWidth, height: scene.imageHeight };
    // The same words as the server's own refusal.
    return size && !sameShape(main, size) ? apiText.forCode('LIGHT_SHAPE', main) : null;
  };

  const upload = async (light: SceneLight, file: File | undefined) => {
    if (!file) return;
    const problem = await problemOf(file);
    if (problem) return setError({ light, text: problem });
    await run(light, () => lights.put({ light, file }));
  };

  const remove = async (light: SceneLight) => {
    const ok = await confirm({
      title: t('editor.lights.removeTitle', 'Remove this time of day?'),
      message: t('editor.lights.removeMessage', 'Visitors will no longer see the building at this time of day. The regions stay.'),
      confirmLabel: t('editor.lights.remove', 'Remove picture'),
      cancelLabel: t('editor.unsaved.keep', 'Keep editing'),
      type: 'danger',
    });
    if (ok) await run(light, () => lights.remove(light));
  };

  return { upload, remove, setMain: (light: SceneLight) => run('main', () => lights.setMain(light)), busy: lights.busy, working: lights.working, error };
}
