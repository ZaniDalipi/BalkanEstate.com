import { Request, Response } from 'express';
import User, { IUser } from '../models/User';
import Property from '../models/Property';
import { syncUserStats, initializeUserStats } from '../utils/statsUpdater';
import { refreshAllAccounts } from '../modules/agencies';
import { recountListings } from '../modules/properties';
import { apiLogger } from '../utils/logger';

// Get all agents with their statistics
export const getAllAgents = async (req: Request, res: Response): Promise<void> => {
  try {
    // Find all users with agent role
    const agents = await User.find({ role: 'agent' })
      .select('name email phone avatarUrl avatarOptions gender city country agencyName agentId licenseNumber licenseVerified stats')
      .lean();

    // Get property counts for each agent
    const agentsWithStats = await Promise.all(
      agents.map(async (agent) => {
        const agentId = String(agent._id);

        // Get active listings count
        const activeListings = await Property.countDocuments({
          sellerId: agentId,
          status: 'active'
        });

        // Calculate rating based on stats (simple algorithm)
        const propertiesSold = agent.stats?.propertiesSold || 0;
        const totalViews = agent.stats?.totalViews || 0;
        const rating = Math.min(5, 3.5 + (propertiesSold * 0.1) + (totalViews / 1000) * 0.05);

        return {
          id: String(agent._id),
          name: agent.name,
          email: agent.email,
          phone: agent.phone,
          avatarUrl: agent.avatarUrl || null,
          avatarOptions: agent.avatarOptions || null,
          gender: agent.gender || 'male',
          city: agent.city,
          country: agent.country,
          agencyName: agent.agencyName,
          agentId: agent.agentId,
          licenseNumber: agent.licenseNumber,
          licenseVerified: agent.licenseVerified,
          totalSalesValue: agent.stats?.totalSalesValue || 0,
          propertiesSold: agent.stats?.propertiesSold || 0,
          activeListings,
          rating: Math.round(rating * 10) / 10, // Round to 1 decimal
          totalViews: agent.stats?.totalViews || 0,
          totalInquiries: agent.stats?.totalInquiries || 0,
        };
      })
    );

    // Sort by total sales value by default
    agentsWithStats.sort((a, b) => b.totalSalesValue - a.totalSalesValue);

    res.json({ agents: agentsWithStats, count: agentsWithStats.length });
  } catch (error) {
    apiLogger.error('Error fetching agents:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get user statistics (uses cached stats from database)
export const getUserStats = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    // Ensure stats are initialized for this user
    await initializeUserStats(userId);

    // Get user with stats
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Get current active listings count
    const activeListings = await Property.countDocuments({
      sellerId: userId,
      status: 'active'
    });

    // Return stats from database (real-time updated)
    const stats = {
      activeListings,
      totalListings: user.totalListingsCreated || 0,
      totalViews: user.stats?.totalViews || 0,
      totalSaves: user.stats?.totalSaves || 0,
      totalInquiries: user.stats?.totalInquiries || 0,
      propertiesSold: user.stats?.propertiesSold || 0,
      totalSalesValue: user.stats?.totalSalesValue || 0,
    };

    res.json({ stats });
  } catch (error) {
    apiLogger.error('Error fetching user stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Sync user statistics (recalculate from database)
export const syncStats = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    // Ensure stats are initialized first
    await initializeUserStats(userId);

    // Call the sync function
    await syncUserStats(userId);

    // Fetch updated stats
    const user = await User.findById(userId);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    await recountListings(user._id);

    // Get current active listings count
    const activeListings = await Property.countDocuments({
      sellerId: userId,
      status: 'active'
    });

    // Return synced stats
    const stats = {
      activeListings,
      totalListings: user.totalListingsCreated || 0,
      totalViews: user.stats?.totalViews || 0,
      totalSaves: user.stats?.totalSaves || 0,
      totalInquiries: user.stats?.totalInquiries || 0,
      propertiesSold: user.stats?.propertiesSold || 0,
      totalSalesValue: user.stats?.totalSalesValue || 0,
    };

    res.json({
      message: 'Statistics synced successfully',
      stats
    });
  } catch (error) {
    apiLogger.error('Error syncing user stats:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Sync all users' subscription counters from database
 * This endpoint recounts all properties for all users and updates their subscription counters
 * Making the database the single source of truth
 */
export const syncAllSubscriptionCounters = async (_req: Request, res: Response): Promise<void> => {
  try {
    const { total, synced, failed } = await refreshAllAccounts();
    res.json({ message: 'Subscription counters synced successfully', totalUsers: total, syncedCount: synced, errorCount: failed });
  } catch (error) {
    apiLogger.error('Error syncing all subscription counters:', error);
    res.status(500).json({ message: 'Server error' });
  }
};
