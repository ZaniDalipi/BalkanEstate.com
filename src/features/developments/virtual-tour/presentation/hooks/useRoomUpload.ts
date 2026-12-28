import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { readImageDimensions } from '../../../components/scene/editor/imageFile';
import { useApiErrorText } from '../../../hooks/useApiErrorText';
import { shrinkPanorama } from '../../data/panoramaPictures';
import { MAX_PANORAMA_BYTES, MIN_PANORAMA_WIDTH, panoramaSizeProblem, panoramaTypeOk } from '../../domain/panoramaFile';
import { MAX_TOUR_ROOMS, guessRoomKind, type TourRoomKind } from '../../domain/tourRooms';

interface RoomUpload {
  /** Being uploaded: the `at`-th of `of`. */
  progress: { at: number; of: number } | null;
  /** What went wrong, per file. */
  problems: string[];
  upload: (files: File[]) => Promise<void>;
}

/**
 * Upload panoramas one after the other: each is checked (type, a whole
 * sphere, large enough), made smaller when it is larger than is ever shown,
 * and its room guessed from the file's name. One bad file doesn't stop the rest.
 */
export function useRoomUpload(have: number, add: (room: { file: File; kind: TourRoomKind }) => Promise<unknown>): RoomUpload {
  const { t } = useTranslation('developments');
  const apiText = useApiErrorText();
  const [progress, setProgress] = useState<RoomUpload['progress']>(null);
  const [problems, setProblems] = useState<string[]>([]);

  /** The file to send, or why it can't be. The words are the server's own for the same refusals. */
  const prepare = async (file: File): Promise<File | string> => {
    if (!panoramaTypeOk(file.type)) return t('inventory.tourRooms.badType', 'Use JPG, PNG or WebP pictures.');
    const size = await readImageDimensions(file);
    if (!size) return t('inventory.tourRooms.unreadable', 'This picture could not be opened.');
    const problem = panoramaSizeProblem(size.width, size.height);
    if (problem === 'shape') return apiText.forCode('PANORAMA_SHAPE');
    if (problem === 'small') return apiText.forCode('PANORAMA_SMALL', { min: MIN_PANORAMA_WIDTH });
    const ready = await shrinkPanorama(file, size.width).catch(() => file);
    return ready.size > MAX_PANORAMA_BYTES ? apiText.forCode('LIMIT_FILE_SIZE', { maxMb: MAX_PANORAMA_BYTES / 1024 / 1024 }) : ready;
  };

  const upload = async (files: File[]) => {
    setProblems([]);
    if (have + files.length > MAX_TOUR_ROOMS) {
      setProblems([apiText.forCode('TOUR_FULL', { max: MAX_TOUR_ROOMS })]);
      return;
    }
    const found: string[] = [];
    for (const [i, file] of files.entries()) {
      setProgress({ at: i + 1, of: files.length });
      try {
        const ready = await prepare(file);
        if (typeof ready === 'string') found.push(`${file.name}: ${ready}`);
        else await add({ file: ready, kind: guessRoomKind(file.name) });
      } catch (err) {
        found.push(`${file.name}: ${apiText.text(err)}`);
      }
    }
    setProblems(found);
    setProgress(null);
  };

  return { progress, problems, upload };
}
