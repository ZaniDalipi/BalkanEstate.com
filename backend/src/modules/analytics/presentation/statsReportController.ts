import { Request, Response } from 'express';
import PageView from '../infrastructure/models/PageView';
import { Property } from '../../properties/models';
import { IUser } from '../../users/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getSubscriptionInfo } from '../domain/viewInsights';

// @desc    Generate analytics report (PDF/CSV)
// @route   GET /api/view-stats/report
// @access  Private (Premium only)
export const generateReport = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const subscriptionInfo = getSubscriptionInfo(currentUser);

    if (!subscriptionInfo.isPremium) {
      res.status(403).json({
        message: 'Report generation is a premium feature',
        upgradeRequired: true,
        subscriptionInfo,
      });
      return;
    }

    const userId = String(currentUser._id);
    const { period = '30d', format = 'json' } = req.query;

    let startDate: Date;
    switch (period) {
      case '7d':
        startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    }

    const properties = await Property.find({ sellerId: userId });
    const propertyIds = properties.map((p) => p._id);

    const viewStats = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: '$entityId',
          totalViews: { $sum: 1 },
          uniqueViews: { $sum: { $cond: ['$isUnique', 1, 0] } },
          avgDuration: { $avg: '$duration' },
          desktopViews: { $sum: { $cond: [{ $eq: ['$deviceType', 'desktop'] }, 1, 0] } },
          mobileViews: { $sum: { $cond: [{ $eq: ['$deviceType', 'mobile'] }, 1, 0] } },
          tabletViews: { $sum: { $cond: [{ $eq: ['$deviceType', 'tablet'] }, 1, 0] } },
          directTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'direct'] }, 1, 0] } },
          searchTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'search'] }, 1, 0] } },
          socialTraffic: { $sum: { $cond: [{ $eq: ['$referrerType', 'social'] }, 1, 0] } },
        },
      },
    ]);

    const dailyStats = await PageView.aggregate([
      {
        $match: {
          entityType: 'property',
          entityId: { $in: propertyIds },
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          views: { $sum: 1 },
          uniqueViews: { $sum: { $cond: ['$isUnique', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const statsMap = new Map(viewStats.map((s) => [String(s._id), s]));
    const propertyReports = properties.map((p: any) => {
      const stats = statsMap.get(String(p._id)) || {};
      return {
        id: p._id,
        title: p.title || 'Untitled',
        address: p.address,
        city: p.city,
        price: p.price,
        status: p.status,
        isPromoted: p.isPromoted,
        promotionTier: p.promotionTier,
        totalViews: stats.totalViews || 0,
        uniqueViews: stats.uniqueViews || 0,
        avgDuration: Math.round(stats.avgDuration || 0),
        deviceBreakdown: {
          desktop: stats.desktopViews || 0,
          mobile: stats.mobileViews || 0,
          tablet: stats.tabletViews || 0,
        },
        trafficSources: {
          direct: stats.directTraffic || 0,
          search: stats.searchTraffic || 0,
          social: stats.socialTraffic || 0,
        },
      };
    });

    const summary = {
      period: period,
      generatedAt: new Date().toISOString(),
      totalProperties: properties.length,
      activeProperties: properties.filter((p: any) => p.status === 'active').length,
      promotedProperties: properties.filter((p: any) => p.isPromoted).length,
      totalViews: propertyReports.reduce((sum, p) => sum + p.totalViews, 0),
      totalUniqueViews: propertyReports.reduce((sum, p) => sum + p.uniqueViews, 0),
      avgViewsPerProperty: propertyReports.length > 0
        ? Math.round(propertyReports.reduce((sum, p) => sum + p.totalViews, 0) / propertyReports.length)
        : 0,
    };

    if (format === 'csv') {
      // Format price with currency
      const formatPrice = (price: number) => {
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: 'EUR',
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(price);
      };

      // Format date
      const formatDate = (date: string) => {
        return new Date(date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      };

      // Build CSV with summary section
      const csvLines: string[] = [];

      // Report Header
      csvLines.push('BALKAN ESTATE - ANALYTICS REPORT');
      csvLines.push('');
      csvLines.push(`Report Period,${period === '7d' ? 'Last 7 Days' : period === '30d' ? 'Last 30 Days' : period === '90d' ? 'Last 90 Days' : 'All Time'}`);
      csvLines.push(`Generated On,${formatDate(summary.generatedAt)}`);
      csvLines.push('');

      // Summary Section
      csvLines.push('SUMMARY');
      csvLines.push(`Total Properties,${summary.totalProperties}`);
      csvLines.push(`Active Properties,${summary.activeProperties}`);
      csvLines.push(`Promoted Properties,${summary.promotedProperties}`);
      csvLines.push(`Total Views,${summary.totalViews.toLocaleString()}`);
      csvLines.push(`Unique Views,${summary.totalUniqueViews.toLocaleString()}`);
      csvLines.push(`Average Views per Property,${summary.avgViewsPerProperty}`);
      csvLines.push('');

      // Properties Table
      csvLines.push('PROPERTY DETAILS');
      csvLines.push('Property Title,Address,City,Price,Status,Promoted,Total Views,Unique Views,Avg Duration,Desktop %,Mobile %,Tablet %,Direct %,Search %,Social %');

      // Property rows with formatted data
      propertyReports.forEach((p) => {
        const deviceTotal = p.deviceBreakdown.desktop + p.deviceBreakdown.mobile + p.deviceBreakdown.tablet || 1;
        const trafficTotal = p.trafficSources.direct + p.trafficSources.search + p.trafficSources.social || 1;

        const row = [
          `"${p.title.replace(/"/g, '""')}"`, // Escape quotes in title
          `"${(p.address || '').replace(/"/g, '""')}"`,
          `"${(p.city || '').replace(/"/g, '""')}"`,
          formatPrice(p.price),
          p.status === 'active' ? 'Active' : p.status === 'sold' ? 'Sold' : p.status,
          p.isPromoted ? 'Yes' : 'No',
          p.totalViews.toLocaleString(),
          p.uniqueViews.toLocaleString(),
          `${p.avgDuration}s`,
          `${Math.round((p.deviceBreakdown.desktop / deviceTotal) * 100)}%`,
          `${Math.round((p.deviceBreakdown.mobile / deviceTotal) * 100)}%`,
          `${Math.round((p.deviceBreakdown.tablet / deviceTotal) * 100)}%`,
          `${Math.round((p.trafficSources.direct / trafficTotal) * 100)}%`,
          `${Math.round((p.trafficSources.search / trafficTotal) * 100)}%`,
          `${Math.round((p.trafficSources.social / trafficTotal) * 100)}%`,
        ];
        csvLines.push(row.join(','));
      });

      // Totals row
      const totalDevice = propertyReports.reduce((sum, p) => sum + p.deviceBreakdown.desktop + p.deviceBreakdown.mobile + p.deviceBreakdown.tablet, 0) || 1;
      const totalTraffic = propertyReports.reduce((sum, p) => sum + p.trafficSources.direct + p.trafficSources.search + p.trafficSources.social, 0) || 1;
      const totalDesktop = propertyReports.reduce((sum, p) => sum + p.deviceBreakdown.desktop, 0);
      const totalMobile = propertyReports.reduce((sum, p) => sum + p.deviceBreakdown.mobile, 0);
      const totalTablet = propertyReports.reduce((sum, p) => sum + p.deviceBreakdown.tablet, 0);
      const totalDirect = propertyReports.reduce((sum, p) => sum + p.trafficSources.direct, 0);
      const totalSearch = propertyReports.reduce((sum, p) => sum + p.trafficSources.search, 0);
      const totalSocial = propertyReports.reduce((sum, p) => sum + p.trafficSources.social, 0);

      csvLines.push('');
      csvLines.push(`TOTALS,,,,,,${summary.totalViews.toLocaleString()},${summary.totalUniqueViews.toLocaleString()},,${Math.round((totalDesktop / totalDevice) * 100)}%,${Math.round((totalMobile / totalDevice) * 100)}%,${Math.round((totalTablet / totalDevice) * 100)}%,${Math.round((totalDirect / totalTraffic) * 100)}%,${Math.round((totalSearch / totalTraffic) * 100)}%,${Math.round((totalSocial / totalTraffic) * 100)}%`);

      // Daily breakdown section
      if (dailyStats.length > 0) {
        csvLines.push('');
        csvLines.push('DAILY VIEWS BREAKDOWN');
        csvLines.push('Date,Total Views,Unique Views');
        dailyStats.forEach((day) => {
          csvLines.push(`${day._id},${day.views},${day.uniqueViews}`);
        });
      }

      csvLines.push('');
      csvLines.push('--- End of Report ---');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename=analytics-report-${period}.csv`);
      res.send(csvLines.join('\n'));
      return;
    }

    res.json({
      report: {
        summary,
        properties: propertyReports.sort((a, b) => b.totalViews - a.totalViews),
        dailyBreakdown: dailyStats,
      },
      subscriptionInfo,
    });
  } catch (error: any) {
    apiLogger.error('Generate report error:', error);
    res.status(500).json({ message: 'Error generating report' });
  }
};
