import { useQuery } from '@tanstack/react-query';
import { getHowItWorksVideos } from '../../data/howItWorksApi';
import { howItWorksKeys } from '../../data/howItWorksKeys';
import type { HowItWorksVideos } from '../../domain/videos';

const NONE: HowItWorksVideos = {};

/**
 * The tutorial videos; none while they load or when the request fails (the
 * page then shows its stand-ins). One request for the whole page.
 */
export function useHowItWorksVideos(): HowItWorksVideos {
  const { data } = useQuery({
    queryKey: howItWorksKeys.videos(),
    queryFn: ({ signal }) => getHowItWorksVideos(signal),
    retry: false,
    staleTime: 5 * 60_000,
  });
  return data ?? NONE;
}
