/** Query keys for ad banners (same shapes as before the move). */
export const adBannerKeys = {
  all: ['adBanners'] as const,

  // Public endpoints (active banners for a page)
  public: () => [...adBannerKeys.all, 'public'] as const,
  publicByPage: (page: string) => [...adBannerKeys.public(), page] as const,

  // Admin endpoint (all banners)
  admin: () => [...adBannerKeys.all, 'admin'] as const,
};
