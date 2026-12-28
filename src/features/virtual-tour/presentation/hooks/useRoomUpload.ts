import { useState } from 'react';
import { readImageDimensions } from '@/src/shared/utils/imageDimensions';
import { shrinkPanorama } from '../../data/panoramaPictures';
import { MAX_PANORAMA_BYTES, panoramaSizeProblem, panoramaTypeOk } from '../../domain/panoramaFile';
import { MAX_TOUR_ROOMS, guessRoomKind, type TourRoomKind } from '../../domain/tourRooms';
import { useTourProblemText } from './useTourProblemText';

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
export function useRoomUpload(have: number, add: (room: { file: File; kind: TourRoomKind }) => Promise<unknown>, errorText: (err: unknown) => string): RoomUpload {
  const { text } = useTourProblemText();
  const [progress, setProgress] = useState<RoomUpload['progress']>(null);
  const [problems, setProblems] = useState<string[]>([]);

  /** The file to send, or why it can't be. */
  const prepare = async (file: File): Promise<File | string> => {
    if (!panoramaTypeOk(file.type)) return text('type');
    const size = await readImageDimensions(file);
    if (!size) return text('unreadable');
    const problem = panoramaSizeProblem(size.width, size.height);
    if (problem) return text(problem);
    const ready = await shrinkPanorama(file, size.width).catch(() => file);
    return ready.size > MAX_PANORAMA_BYTES ? text('size') : ready;
  };

  const upload = async (files: File[]) => {
    setProblems([]);
    if (have + files.length > MAX_TOUR_ROOMS) {
      setProblems([text('full')]);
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
        found.push(`${file.name}: ${errorText(err)}`);
      }
    }
    setProblems(found);
    setProgress(null);
  };

  return { progress, problems, upload };
}
