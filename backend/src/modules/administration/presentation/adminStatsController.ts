import { Request, Response } from 'express';
import { User } from '../../users/models';
import { Agent, Agency } from '../../agencies/models';
import { Property } from '../../properties/models';
import { DiscountCode } from '../../billing/models';
import { Inquiry } from '../../messaging/models';
import { getWhitelistConfig } from '../../../middleware/adminAuth';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { migratePropertySchema } from '../../properties/module';

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/stats
// @access  Private/Admin + VPN
export const getAdminStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      totalUsers,
      totalAgents,
      totalAgencies,
      totalProperties,
      activeDiscountCodes,
      todayUsers,
      todayProperties,
      totalInquiries,
      newInquiries,
      pendingVillas,
    ] = await Promise.all([
      User.countDocuments(),
      Agent.countDocuments({ isActive: true }),
      Agency.countDocuments(),
      Property.countDocuments(),
      DiscountCode.countDocuments({ isActive: true }),
      User.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
      Property.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
      Inquiry.countDocuments(),
      Inquiry.countDocuments({ status: 'new' }),
      Property.countDocuments({ propertyType: 'luxury-villa', villaApprovalStatus: 'pending' }),
    ]);

    // User role breakdown
    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
    ]);

    // Property status breakdown
    const propertiesByStatus = await Property.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Subscription status
    const subscribedUsers = await User.countDocuments({ isSubscribed: true });

    res.json({
      overview: {
        totalUsers,
        totalAgents,
        totalAgencies,
        totalProperties,
        activeDiscountCodes,
        subscribedUsers,
        todayUsers,
        todayProperties,
        totalInquiries,
        newInquiries,
        pendingVillas,
      },
      usersByRole: usersByRole.reduce((acc: any, item: any) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      propertiesByStatus: propertiesByStatus.reduce((acc: any, item: any) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
    });
  } catch (error: any) {
    adminLogger.error('Get admin stats error:', error);
    res.status(500).json({ message: 'Error fetching admin statistics' });
  }
};

// @desc    Get system configuration
// @route   GET /api/admin/config
// @access  Private/Admin + VPN
export const getSystemConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json({
      environment: process.env.NODE_ENV || 'development',
      nodeVersion: process.version,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      vpnWhitelistCount: getWhitelistConfig().ips.length,
      features: {
        discountCodes: true,
        gamification: true,
        subscriptions: true,
        payments: true,
      },
    });
  } catch (error: any) {
    adminLogger.error('Get system config error:', error);
    res.status(500).json({ message: 'Error fetching system config' });
  }
};

// @desc    Sync property schema — adds missing attributes and indexes to all properties
// @route   POST /api/admin/sync-property-schema
// @access  Private/Admin
export const syncPropertySchema = async (req: Request, res: Response): Promise<void> => {
  try {
    // Sync missing document attributes
    const { commonUpdated, rentalUpdated } = await migratePropertySchema();

    // Sync missing indexes
    await Property.syncIndexes();
    const indexes = await Property.collection.indexes();

    invalidateCache('/api/properties');

    res.json({
      success: true,
      message: 'Property schema synced successfully',
      commonUpdated,
      rentalUpdated,
      indexCount: indexes.length,
    });
  } catch (error: any) {
    adminLogger.error('Sync property schema error:', error);
    res.status(500).json({ message: 'Error syncing property schema' });
  }
};
