import { useMutation, useQueryClient } from '@tanstack/react-query';
import { developmentKeys } from '../../../api/developmentKeys';
import { deleteLightImage, putLightImage, setMainLight } from '../../data/sceneLightsApi';
import type { SceneLight } from '../../domain/timeOfDay';

/** Changes to one view's times of day. They are live at once, so the public cache goes too. */
export function useSceneLights(developmentId: string, sceneId: string) {
  const qc = useQueryClient();
  const onSuccess = async () => {
    void qc.invalidateQueries({ queryKey: developmentKeys.public() });
    // Awaited, so the panel stays busy until the view shows the change.
    await qc.invalidateQueries({ queryKey: developmentKeys.scenes(developmentId) });
  };
  const main = useMutation({ mutationFn: (light: SceneLight) => setMainLight(developmentId, sceneId, light), onSuccess });
  const put = useMutation({ mutationFn: (v: { light: SceneLight; file: File }) => putLightImage(developmentId, sceneId, v.light, v.file), onSuccess });
  const remove = useMutation({ mutationFn: (light: SceneLight) => deleteLightImage(developmentId, sceneId, light), onSuccess });

  return {
    setMain: main.mutateAsync,
    put: put.mutateAsync,
    remove: remove.mutateAsync,
    /** The light whose picture is being uploaded or removed. */
    working: put.isPending ? put.variables?.light : remove.isPending ? remove.variables : undefined,
    busy: main.isPending || put.isPending || remove.isPending,
  };
}
