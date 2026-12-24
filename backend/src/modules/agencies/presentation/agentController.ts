import { Request, Response } from 'express';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import { agentTotals, searchAgents } from '../application/searchAgents';
import Agent from '../infrastructure/models/Agent';
import { Property } from '../../properties/models';
import { CityMarketData } from '../../market/models';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getParam, getObjectIdParam, isValidObjectId } from '../../../shared/utils/validateParams';

// @desc    Get all agents
// @route   GET /api/agents
// @access  Public
export const getAgents = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json(await searchAgents(req.query));
  } catch (error: any) {
    apiLogger.error('Get agents error:', error);
    res.status(500).json({ message: 'Error fetching agents' });
  }
};

// @desc    The whole directory in figures
// @route   GET /api/agents/totals
// @access  Public
export const getAgentTotals = async (_req: Request, res: Response): Promise<void> => {
  try {
    res.json(await agentTotals());
  } catch (error: any) {
    apiLogger.error('Get agent totals error:', error);
    res.status(500).json({ message: 'Error fetching agent totals' });
  }
};

// @desc    Get single agent by ID
// @route   GET /api/agents/:id
// @access  Public
export const getAgent = async (req: Request, res: Response): Promise<void> => {
  try {
    let agent = null;
    const id = getParam(req, 'id');

    // Only try findById if the id is a valid ObjectId format (avoids CastError)
    if (isValidObjectId(id)) {
      agent = await Agent.findById(id)
        .populate('userId', 'name email phone avatarUrl avatarOptions gender city country address')
        .populate('agencyId', 'name logo coverGradient coverImage slug type')
        .populate('testimonials.userId', 'name avatarUrl avatarOptions gender');
    }

    // Fallback: search by custom agentId field
    if (!agent) {
      agent = await Agent.findOne({ agentId: id })
        .populate('userId', 'name email phone avatarUrl avatarOptions gender city country address')
        .populate('agencyId', 'name logo coverGradient coverImage slug type')
        .populate('testimonials.userId', 'name avatarUrl avatarOptions gender');
    }

    // Fallback: search by userId (for agency agent listings that use User ObjectId)
    if (!agent && isValidObjectId(id)) {
      agent = await Agent.findOne({ userId: id })
        .populate('userId', 'name email phone avatarUrl avatarOptions gender city country address')
        .populate('agencyId', 'name logo coverGradient coverImage slug type')
        .populate('testimonials.userId', 'name avatarUrl avatarOptions gender');
    }

    if (!agent) {
      res.status(404).json({ message: 'Agent not found' });
      return;
    }

    res.json({ agent });
  } catch (error: any) {
    apiLogger.error('Get agent error:', error);
    res.status(500).json({ message: 'Error fetching agent' });
  }
};

// @desc    Get agent by user ID
// @route   GET /api/agents/user/:userId
// @access  Public
export const getAgentByUserId = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;

    const agent = await Agent.findOne({ userId })
      .populate('userId', 'name email phone avatarUrl avatarOptions gender city country address')
      .populate('agencyId', 'name logo coverGradient coverImage slug type')
      .populate('testimonials.userId', 'name avatarUrl avatarOptions gender');

    if (!agent) {
      res.status(404).json({ message: 'Agent not found' });
      return;
    }

    res.json({ agent });
  } catch (error: any) {
    apiLogger.error('Get agent by user ID error:', error);
    res.status(500).json({ message: 'Error fetching agent' });
  }
};

// @desc    Get market insights for agent's service area
// @route   GET /api/agents/:id/market-insights
// @access  Public
export const getAgentMarketInsights = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agent = await Agent.findById(id)
      .populate('userId', 'city country');

    if (!agent) {
      res.status(404).json({ message: 'Agent not found' });
      return;
    }

    // Get the agent's primary service area (first in the list) or user's city
    const userInfo = agent.userId as any;
    let primaryCity = agent.serviceAreas?.[0] || userInfo?.city;
    let primaryCountry = userInfo?.country;

    // If no service area, try to get from the user's location
    if (!primaryCity && userInfo) {
      primaryCity = userInfo.city;
      primaryCountry = userInfo.country;
    }

    if (!primaryCity) {
      res.json({
        success: true,
        hasData: false,
        message: 'No service area defined for this agent',
        insights: null,
      });
      return;
    }

    // Get market data for the service area
    const marketData = await CityMarketData.findOne({
      city: { $regex: new RegExp(`^${escapeRegex(primaryCity)}$`, 'i') },
    }).lean();

    // Calculate agent-specific metrics from their properties
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Get agent's properties in this area
    const agentProperties = await Property.find({
      userId: agent.userId,
      status: { $in: ['active', 'sold'] },
    });

    // Calculate agent's average days on market for sold properties
    const soldProperties = agentProperties.filter(p => p.status === 'sold' && p.createdAt && p.updatedAt);
    const agentAvgDaysOnMarket = soldProperties.length > 0
      ? Math.round(
          soldProperties.reduce((sum, p) => {
            const daysOnMarket = Math.floor((p.updatedAt.getTime() - p.createdAt.getTime()) / (1000 * 60 * 60 * 24));
            return sum + daysOnMarket;
          }, 0) / soldProperties.length
        )
      : null;

    // Get total listings in the area for comparison
    const areaListingsCount = await Property.countDocuments({
      city: { $regex: new RegExp(`^${escapeRegex(primaryCity)}$`, 'i') },
      status: 'active',
    });

    // Calculate agent's market share in this area
    const agentActiveListings = agentProperties.filter(p => p.status === 'active').length;
    const marketShare = areaListingsCount > 0
      ? Math.round((agentActiveListings / areaListingsCount) * 100 * 10) / 10
      : 0;

    // Determine market activity level
    let marketActivity: 'High' | 'Medium' | 'Low' = 'Medium';
    if (marketData) {
      if (marketData.demandScore >= 80 || marketData.marketTrend === 'rising') {
        marketActivity = 'High';
      } else if (marketData.demandScore <= 50 || marketData.marketTrend === 'declining') {
        marketActivity = 'Low';
      }
    }

    const insights = {
      serviceArea: {
        city: primaryCity,
        country: primaryCountry || marketData?.country,
      },
      marketData: marketData ? {
        avgDaysOnMarket: marketData.averageDaysOnMarket,
        priceGrowthYoY: marketData.priceGrowthYoY,
        marketActivity,
        demandScore: marketData.demandScore,
        avgPricePerSqm: marketData.avgPricePerSqm,
        marketTrend: marketData.marketTrend,
        topNeighborhoods: marketData.topNeighborhoods,
        investmentScore: marketData.investmentScore,
        rentalYield: marketData.rentalYield,
        lastUpdated: marketData.lastUpdated,
      } : null,
      agentMetrics: {
        avgDaysOnMarket: agentAvgDaysOnMarket,
        activeListings: agentActiveListings,
        totalSold: soldProperties.length,
        marketShare,
        areaListingsCount,
      },
    };

    res.json({
      success: true,
      hasData: !!marketData,
      insights,
    });
  } catch (error: any) {
    apiLogger.error('Get agent market insights error:', error);
    res.status(500).json({ message: 'Error fetching market insights' });
  }
};

// @desc    Get top N agents by score (leaderboard)
// @route   GET /api/agents/leaderboard
// @access  Public
export const getTopAgents = async (req: Request, res: Response): Promise<void> => {
  try {
    const limitNum = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const agents = await Agent.find({ isActive: true })
      .populate('userId', 'name email phone avatarUrl avatarOptions gender city country address')
      .populate('agencyId', 'name logo coverGradient coverImage slug type')
      .sort({ score: -1, rating: -1 })
      .limit(limitNum)
      .lean();

    const Property = (await import('../../properties/models')).Property;
    const userIds = agents
      .map((a: any) => a.userId?._id)
      .filter(Boolean);

    const propertyCounts = await Property.aggregate([
      { $match: { sellerId: { $in: userIds }, status: { $in: ['active', 'pending'] } } },
      { $group: { _id: '$sellerId', count: { $sum: 1 } } },
    ]);
    const countByUser = new Map(
      propertyCounts.map((pc: { _id: unknown; count: number }) => [String(pc._id), pc.count])
    );
    const agentsWithCounts = agents.map((agent: any) => ({
      ...agent,
      activeListings: countByUser.get(String(agent.userId?._id)) ?? agent.activeListings ?? 0,
    }));

    res.json({ agents: agentsWithCounts });
  } catch (error: any) {
    apiLogger.error('Get top agents error:', error);
    res.status(500).json({ message: 'Error fetching leaderboard' });
  }
};
