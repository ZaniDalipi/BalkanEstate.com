import { apiRequest } from '@/src/infrastructure/api/httpClient';
import type { HowItWorksVideos } from '../domain/videos';

/** The admin-managed tutorial videos, grouped by subsection (public, no sign-in). */
export const getHowItWorksVideos = (signal?: AbortSignal): Promise<HowItWorksVideos> =>
  apiRequest<HowItWorksVideos>('/site-content/how-it-works', { signal });
