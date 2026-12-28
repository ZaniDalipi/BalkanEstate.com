import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { readApiError } from '@/src/shared/api/apiErrorInfo';
import { MAX_PANORAMA_BYTES, MIN_PANORAMA_WIDTH } from '../../domain/panoramaFile';
import { TOUR_PROBLEM_TEXT, problemOfRefusal, type TourProblem } from '../../domain/tourProblems';
import { MAX_TOUR_ROOMS } from '../../domain/tourRooms';

const LIMITS = { min: MIN_PANORAMA_WIDTH, max: MAX_TOUR_ROOMS, maxMb: MAX_PANORAMA_BYTES / 1024 / 1024 };

/** Why a 360° picture could not be added, in the reader's language. */
export function useTourProblemText() {
  const { t } = useTranslation('virtualTour');
  return useMemo(() => {
    const text = (problem: TourProblem): string => t(`problems.${problem}`, { ...LIMITS, defaultValue: TOUR_PROBLEM_TEXT[problem] });
    return { text, forError: (err: unknown): string => text(problemOfRefusal(readApiError(err))) };
  }, [t]);
}
