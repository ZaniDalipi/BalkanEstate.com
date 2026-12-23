/**
 * When people use the site and what they last searched for, so recommendations
 * arrive at a good moment. Imports nothing: the search itself reports to it.
 */

// Track user activity patterns (in-memory, consider Redis for production)
export interface UserActivityPattern {
  userId: string;
  activityHours: Map<number, number>; // hour (0-23) -> activity count
  lastSearchCriteria: SearchCriteria | null;
  lastActiveAt: Date;
}

interface SearchCriteria {
  city?: string;
  country?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  maxBeds?: number;
}

const userActivityPatterns = new Map<string, UserActivityPattern>();

/**
 * Track user activity for hot hours analysis
 */
export const trackUserActivity = (userId: string, searchCriteria?: SearchCriteria): void => {
  const currentHour = new Date().getHours();

  let pattern = userActivityPatterns.get(userId);
  if (!pattern) {
    pattern = {
      userId,
      activityHours: new Map(),
      lastSearchCriteria: null,
      lastActiveAt: new Date(),
    };
    userActivityPatterns.set(userId, pattern);
  }

  // Increment activity count for current hour
  const currentCount = pattern.activityHours.get(currentHour) || 0;
  pattern.activityHours.set(currentHour, currentCount + 1);

  // Update search criteria if provided
  if (searchCriteria) {
    pattern.lastSearchCriteria = searchCriteria;
  }

  pattern.lastActiveAt = new Date();
};

/**
 * Get user's hot hours (most active times)
 */
export const getUserHotHours = (userId: string): number[] => {
  const pattern = userActivityPatterns.get(userId);
  if (!pattern || pattern.activityHours.size === 0) {
    // Default hot hours if no data: 9am, 12pm, 6pm, 8pm
    return [9, 12, 18, 20];
  }

  // Sort hours by activity count and return top 3
  const sortedHours = [...pattern.activityHours.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([hour]) => hour);

  return sortedHours.length > 0 ? sortedHours : [9, 12, 18, 20];
};

/**
 * Check if current time is a hot hour for the user
 */
export const isHotHour = (userId: string): boolean => {
  const hotHours = getUserHotHours(userId);
  const currentHour = new Date().getHours();
  return hotHours.includes(currentHour);
};

export const activityPatternOf = (userId: string): UserActivityPattern | undefined => userActivityPatterns.get(userId);

/**
 * Cleanup old activity patterns (run periodically)
 */
export const cleanupOldPatterns = (): void => {
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;

  for (const [userId, pattern] of userActivityPatterns.entries()) {
    if (pattern.lastActiveAt.getTime() < thirtyDaysAgo) {
      userActivityPatterns.delete(userId);
    }
  }
};
