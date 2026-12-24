import type { IUser } from '../../users/models';

/**
 * Check if user has premium analytics access
 */
const hasPremiumAnalytics = (user: IUser): boolean => {
  const tier = user.subscription?.tier || 'free';
  return ['pro', 'agency_owner', 'agency_agent'].includes(tier);
};

/**
 * Get subscription tier display info
 */
export const getSubscriptionInfo = (user: IUser) => {
  const tier = user.subscription?.tier || 'free';
  return {
    tier,
    isPremium: hasPremiumAnalytics(user),
    canAccessDetailedStats: hasPremiumAnalytics(user),
    canAccessReports: hasPremiumAnalytics(user),
    canAccessInsights: hasPremiumAnalytics(user),
  };
};

/**
 * Generate smart insights for properties
 */
export function generatePropertyInsights(propertiesStats: any[]): any[] {
  const insights: any[] = [];

  if (propertiesStats.length === 0) return insights;

  const avgViews = propertiesStats.reduce((sum, p) => sum + p.periodViews, 0) / propertiesStats.length;
  const promotedProperties = propertiesStats.filter((p) => p.isPromoted);
  const nonPromotedProperties = propertiesStats.filter((p) => !p.isPromoted);

  // Insight 1: Promotion effectiveness
  if (promotedProperties.length > 0 && nonPromotedProperties.length > 0) {
    const promotedAvg = promotedProperties.reduce((sum, p) => sum + p.periodViews, 0) / promotedProperties.length;
    const nonPromotedAvg = nonPromotedProperties.reduce((sum, p) => sum + p.periodViews, 0) / nonPromotedProperties.length;

    if (promotedAvg > nonPromotedAvg && nonPromotedAvg > 0) {
      const multiplier = (promotedAvg / nonPromotedAvg).toFixed(1);
      insights.push({
        type: 'promotion_success',
        icon: 'sparkles',
        title: 'Promotions are working!',
        message: `Your promoted listings get ${multiplier}x more views than non-promoted ones.`,
        priority: 'success',
      });
    }
  }

  // Insight 2: Underperforming listings that could benefit from promotion
  const underperformers = propertiesStats
    .filter((p) => !p.isPromoted && p.periodViews < avgViews * 0.5 && p.status === 'active')
    .slice(0, 3);

  if (underperformers.length > 0) {
    insights.push({
      type: 'promote_suggestion',
      icon: 'trending-up',
      title: 'Boost these listings',
      message: `${underperformers.length} listing(s) are getting fewer views than average. Consider promoting them to increase visibility.`,
      priority: 'warning',
      properties: underperformers.map((p) => ({
        id: p.propertyId,
        title: p.title,
        views: p.periodViews,
      })),
    });
  }

  // Insight 3: Top performer recognition
  const topPerformer = propertiesStats.reduce((max, p) =>
    p.periodViews > (max?.periodViews || 0) ? p : max, null);

  if (topPerformer && topPerformer.periodViews > avgViews * 2) {
    insights.push({
      type: 'top_performer',
      icon: 'trophy',
      title: 'Star listing!',
      message: `"${topPerformer.title}" is your top performer with ${topPerformer.periodViews} views - ${(topPerformer.periodViews / avgViews).toFixed(1)}x above average!`,
      priority: 'success',
      propertyId: topPerformer.propertyId,
    });
  }

  // Insight 4: No views warning
  const noViewsProperties = propertiesStats.filter((p) => p.periodViews === 0 && p.status === 'active');
  if (noViewsProperties.length > 0) {
    insights.push({
      type: 'no_views_warning',
      icon: 'exclamation',
      title: 'Listings need attention',
      message: `${noViewsProperties.length} active listing(s) received no views in this period. Consider updating photos or descriptions.`,
      priority: 'error',
      properties: noViewsProperties.slice(0, 5).map((p) => ({
        id: p.propertyId,
        title: p.title,
      })),
    });
  }

  // Insight 5: Price vs Views correlation hint
  const activeProps = propertiesStats.filter((p) => p.status === 'active' && p.price);
  if (activeProps.length >= 3) {
    const sortedByPrice = [...activeProps].sort((a, b) => a.price - b.price);
    const cheapHalf = sortedByPrice.slice(0, Math.floor(sortedByPrice.length / 2));
    const expensiveHalf = sortedByPrice.slice(Math.floor(sortedByPrice.length / 2));

    const cheapAvgViews = cheapHalf.reduce((sum, p) => sum + p.periodViews, 0) / cheapHalf.length;
    const expensiveAvgViews = expensiveHalf.reduce((sum, p) => sum + p.periodViews, 0) / expensiveHalf.length;

    if (cheapAvgViews > expensiveAvgViews * 1.5) {
      insights.push({
        type: 'price_insight',
        icon: 'currency',
        title: 'Price affects visibility',
        message: 'Lower-priced listings are getting more attention. Consider competitive pricing for better engagement.',
        priority: 'info',
      });
    }
  }

  return insights;
}
