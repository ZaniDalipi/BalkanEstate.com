/** Query keys of the how-it-works feature. */
export const howItWorksKeys = {
  all: ['how-it-works'] as const,
  videos: () => [...howItWorksKeys.all, 'videos'] as const,
};
