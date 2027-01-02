import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import { agencyText, ranksAgencies, searchAgencies } from '../application/searchAgencies';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import Agent from '../infrastructure/models/Agent';
import { Property } from '../../properties/models';
import { getParam, getObjectIdParam, isValidObjectId } from '../../../shared/utils/validateParams';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { decodeId } from '../../../shared/utils/idObfuscation';
import { PUBLIC_ID_PATTERN } from '../../../contracts/ids';
import { withPublicIds } from '../domain/leaderboardIds';
import { generateAgentId } from '../domain/agentId';
import { withoutMemberFields } from '../domain/publicAgency';
import { agencyRoleOf, isManager } from '../../../shared/authorization';
import { pagingOf } from '../../../shared/utils/paging';

// @desc    Get all agencies (public, with featured rotation)
// @route   GET /api/agencies
// @access  Public
export const getAgencies = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { city, country, featured, page = 1, limit = 12, name, search } = req.query;

    const filter: any = {};

    // Universal search - searches across multiple fields
    if (search && typeof search === 'string' && search.trim()) {
      Object.assign(filter, agencyText(search));
      agencyLogger.info(`🔍 Universal search for agencies: "${search}"`);
    } else {
      // Legacy individual field filters (for backward compatibility)
      if (city) {
        filter.city = new RegExp(escapeRegex(city as string), 'i');
        agencyLogger.info(`🔍 Filtering agencies by city: ${city}`);
      }

      if (country) {
        filter.country = new RegExp(escapeRegex(country as string), 'i');
        agencyLogger.info(`🔍 Filtering agencies by country: ${country}`);
      }

      if (name) {
        filter.name = new RegExp(escapeRegex(name as string), 'i');
        agencyLogger.info(`🔍 Filtering agencies by name: ${name}`);
      }
    }

    if (featured === 'true') {
      filter.isFeatured = true;
      agencyLogger.info(`⭐ Filtering for featured agencies only`);
    }

    const pageNum = Number(page);
    const limitNum = Number(limit);

    // Validate pagination parameters
    if (isNaN(pageNum) || pageNum < 1) {
      res.status(400).json({ message: 'Invalid page number' });
      return;
    }

    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      res.status(400).json({ message: 'Invalid limit (must be 1-100)' });
      return;
    }

    const skip = (pageNum - 1) * limitNum;

    agencyLogger.info(`📄 Fetching agencies: page ${pageNum}, limit ${limitNum}, skip ${skip}`);

    // The directory page asks for an order; it is worked out over everything that matches.
    const ranked = ranksAgencies(req.query.sort) ? await searchAgencies(req.query.sort, filter, skip, limitNum) : null;

    const found = await Agency.find(ranked ? { _id: { $in: ranked.ids } } : filter)
      .populate('ownerId', 'name email phone avatarUrl avatarOptions gender')
      .populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
      .populate('admins', 'name email phone avatarUrl avatarOptions gender')
      .sort({ score: -1, isFeatured: -1, _id: -1 })
      .skip(ranked ? 0 : skip)
      .limit(limitNum)
      .lean(); // Use lean() for better performance when we don't need document methods
    const place = new Map(ranked?.ids.map((id, index) => [id, index]));
    const agencies = ranked ? found.sort((a, b) => (place.get(String(a._id)) ?? 0) - (place.get(String(b._id)) ?? 0)) : found;

    // Import Property model at the top if not already imported
    const Property = (await import('../../properties/models')).Property;

    // Calculate totalProperties for ALL agencies in a single aggregation query
    const allAgentIds = agencies.flatMap((agency: any) =>
      agency.agents?.map((agent: any) => agent._id) || []
    );

    const propertyCounts = await Property.aggregate([
      { $match: { sellerId: { $in: allAgentIds }, status: { $in: ['active', 'pending'] } } },
      { $group: { _id: '$sellerId', count: { $sum: 1 } } },
    ]);

    // Build a map of agentId -> count for fast lookup
    const countByAgent = new Map(
      propertyCounts.map(pc => [String(pc._id), pc.count])
    );

    const agenciesWithCounts = agencies.map((agency: any) => {
      const agentIds = agency.agents?.map((agent: any) => agent._id) || [];
      const totalProperties = agentIds.reduce(
        (sum: number, id: any) => sum + (countByAgent.get(String(id)) || 0), 0
      );
      return { ...withoutMemberFields(agency), totalProperties, totalAgents: agency.agents?.length || 0 };
    });

    const total = ranked ? ranked.total : await Agency.countDocuments(filter);

    agencyLogger.info(`✅ Found ${agencies.length} agencies out of ${total} total`);

    res.json({
      agencies: agenciesWithCounts,
      ...(ranked ? { summary: ranked.summary } : {}),
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error: any) {
    agencyLogger.error('❌ Get agencies error:', error);
    agencyLogger.error('Stack trace:', error.stack);
    res.status(500).json({
      message: 'Error fetching agencies',
      filters: req.query
    });
  }
};

// @desc    Get single agency by ID or slug
// @route   GET /api/agencies/:country/:name OR GET /api/agencies/:idOrSlug
// @access  Public
export const getAgency = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const country = getParam(req, 'country');
    const name = getParam(req, 'name');
    const idOrSlug = getParam(req, 'idOrSlug');

    // Construct slug from country/name or use idOrSlug
    let identifier = idOrSlug as string | undefined;
    if (country && name) {
      identifier = `${country}/${name}`;
      agencyLogger.info(`🔍 Looking up agency by country/name: ${identifier}`);
    } else if (idOrSlug) {
      agencyLogger.info(`🔍 Looking up agency by idOrSlug: ${idOrSlug}`);
    }

    if (!identifier) {
      agencyLogger.error('❌ getAgency: No identifier provided');
      res.status(400).json({ message: 'Agency ID or slug is required' });
      return;
    }

    // Try to find by ID first, then by slug
    let agency;
    let lookupMethod = '';

    // A database id, or the public id listings send for their seller's agency.
    const agencyObjectId = isValidObjectId(identifier)
      ? identifier
      : PUBLIC_ID_PATTERN.test(identifier) ? decodeId(identifier) : null;
    if (agencyObjectId) {
      lookupMethod = 'ID';
      agencyLogger.info(`🔑 Attempting lookup by ObjectId: ${agencyObjectId}`);
      agency = await Agency.findById(agencyObjectId)
        .populate('ownerId', 'name email phone avatarUrl avatarOptions gender')
        .populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
        .populate('admins', 'name email phone avatarUrl avatarOptions gender');
    }

    if (!agency) {
      lookupMethod = 'slug';
      const slugLower = identifier.toLowerCase();
      agencyLogger.info(`🏷️  Attempting lookup by slug: ${slugLower}`);
      agency = await Agency.findOne({ slug: slugLower })
        .populate('ownerId', 'name email phone avatarUrl avatarOptions gender')
        .populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
        .populate('admins', 'name email phone avatarUrl avatarOptions gender');
    }

    // If not found and slug contains forward slash, try converting to comma format for backward compatibility
    if (!agency && identifier.includes('/')) {
      lookupMethod = 'slug (legacy format)';
      const legacySlug = identifier.toLowerCase().replace('/', ',');
      agencyLogger.info(`🏷️  Attempting lookup by legacy slug format: ${legacySlug}`);
      agency = await Agency.findOne({ slug: legacySlug })
        .populate('ownerId', 'name email phone avatarUrl avatarOptions gender')
        .populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
        .populate('admins', 'name email phone avatarUrl avatarOptions gender');
    }

    if (!agency) {
      agencyLogger.error(`❌ Agency not found for identifier: ${identifier}`);
      res.status(404).json({
        message: 'Agency not found',
      });
      return;
    }

    agencyLogger.info(`✅ Agency found via ${lookupMethod}: ${agency.name} (ID: ${agency._id})`);

    // Validate that populated fields were successful
    if (!agency.ownerId) {
      agencyLogger.warn(`⚠️  Agency owner not found or failed to populate for agency: ${agency._id}`);
    }

    // Auto-add owner/admin as member if they're viewing the agency and not already a member
    if (req.user) {
      const currentUser = req.user as IUser;
      const userId = String(currentUser._id);
      const ownerId = String(agency.ownerId._id || agency.ownerId);
      const agencyAdmins = agency.admins?.map((id: any) => String(id)) || [];
      const agencyAgents = agency.agents.map((agent: any) => String(agent._id || agent));

      // Check if user is owner or admin but not in the agents array
      const isOwnerOrAdmin = userId === ownerId || agencyAdmins.includes(userId);
      if (isOwnerOrAdmin && !agencyAgents.includes(userId)) {
        agencyLogger.info(`👤 Auto-adding owner/admin ${userId} to agency members`);

        // Add user to agents array
        agency.agents.push(new mongoose.Types.ObjectId(userId));
        agency.totalAgents = (agency.totalAgents || 0) + 1;
        await agency.save();

        // Update user's agency info if not already set
        const user = await User.findById(userId);
        if (user) {
          if (!user.agencyId) {
            user.agencyId = new mongoose.Types.ObjectId(String(agency._id));
            user.agencyName = agency.name;
            if (user.role !== 'agent') {
              user.role = 'agent';
            }
          }

          // Create or update Agent profile when user joins agency
          let agentProfile = await Agent.findOne({ userId: user._id });
          const licenseNumber = agentProfile?.licenseNumber || `LIC-${Date.now()}`;

          if (agentProfile) {
            // Update existing agent profile with new agency
            agentProfile.agencyId = agency._id as mongoose.Types.ObjectId;
            agentProfile.agencyName = agency.name;
            await agentProfile.save();
            // Updated existing agent profile
          } else {
            // Create new agent profile
            const agentId = generateAgentId();
            agentProfile = await Agent.create({
              userId: user._id,
              agencyId: agency._id,
              agencyName: agency.name,
              agentId,
              licenseNumber,
              licenseVerified: false,
            });
            // Created new agent profile
          }

          // Update user with agent ID
          user.agentId = agentProfile.agentId;
          await user.save();
          agencyLogger.info(`✅ User ${userId} profile updated with agency info`);
        }

        // Re-populate agents to include the newly added admin
        await agency.populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating');
      }
    }

    // Get agency's properties with error handling
    let properties: any[] = [];
    try {
      const sellerIds = [agency.ownerId, ...agency.agents].filter(Boolean);
      agencyLogger.info(`🏠 Fetching properties for ${sellerIds.length} sellers (owner + ${agency.agents.length} agents)`);

      const rawProperties = await Property.find({
        sellerId: { $in: sellerIds },
        status: { $in: ['active', 'sold'] }, // Include both active and sold properties
        createdAsRole: 'agent', // Only show listings posted as agent on the agency page
      })
        .populate('sellerId', 'name email phone avatarUrl avatarOptions gender role agencyName')
        .sort({ createdAt: -1 })
        .lean();

      // Transform sellerId to seller for frontend compatibility
      // PropertyCard expects: { type, name, avatarUrl, phone, agencyName, agencyLogo, agencyId }
      properties = rawProperties.map((prop: any) => {
        const sellerData = prop.sellerId;
        return {
          ...prop,
          id: prop._id.toString(),
          seller: sellerData ? {
            type: sellerData.role === 'agent' ? 'agent' : 'private',
            name: sellerData.name || 'Unknown',
            avatarUrl: sellerData.avatarUrl,
            phone: sellerData.phone || '',
            agencyName: sellerData.agencyName || agency.name,
            agencyLogo: agency.logo,
            agencyId: String(agency._id),
          } : {
            type: 'agent',
            name: 'Unknown Agent',
            phone: '',
            agencyName: agency.name,
            agencyLogo: agency.logo,
            agencyId: String(agency._id),
          },
        };
      });

      agencyLogger.info(`✅ Found ${properties.length} properties for agency`);
    } catch (propertyError: any) {
      agencyLogger.error(`⚠️  Error fetching properties for agency ${agency._id}:`, propertyError.message);
      // Continue anyway, return agency without properties
      properties = [];
    }

    // Calculate sales statistics
    const soldProperties = properties.filter(p => p.status === 'sold');
    const twelveMonthsAgo = Date.now() - (365 * 24 * 60 * 60 * 1000);
    const soldPropertiesLast12Months = soldProperties.filter(p => {
      return p.soldAt && p.soldAt >= twelveMonthsAgo;
    });

    const soldPrices = soldProperties.map(p => p.price).filter(Boolean);
    const salesStats = {
      salesLast12Months: soldPropertiesLast12Months.length,
      totalSales: soldProperties.length,
      minPrice: soldPrices.length > 0 ? Math.min(...soldPrices) : 0,
      maxPrice: soldPrices.length > 0 ? Math.max(...soldPrices) : 0,
      averagePrice: soldPrices.length > 0
        ? soldPrices.reduce((sum, price) => sum + price, 0) / soldPrices.length
        : 0,
    };

    // Include sales stats and calculated totals in agency object
    const activeProperties = properties.filter(p => p.status === 'active' || p.status === 'pending');

    // SECURITY: Only include invitationCode for owner, admins, or existing members
    const requestUserId = req.user ? String((req.user as IUser)._id) : null;
    const ownerId = String(agency.ownerId._id || agency.ownerId);
    const adminIds = agency.admins?.map((id: any) => String(id._id || id)) || [];
    const agentIds = agency.agents.map((agent: any) => String(agent._id || agent));
    const viewerRole = requestUserId ? agencyRoleOf({ ownerId, admins: adminIds, agents: agentIds }, requestUserId) : null;
    const isManagerView = isManager(viewerRole);

    const agencyFields = agency.toObject();
    const { invitationCode, agentCoupons: rawAgentCoupons, promotionCoupons, subscription } = agencyFields;
    const publicAgencyFields = withoutMemberFields(agencyFields as unknown as Record<string, unknown>);

    // Transform agentCoupons from raw array to structured object for frontend
    let agentCouponsData: Record<string, unknown> | undefined;
    if (isManagerView && rawAgentCoupons && Array.isArray(rawAgentCoupons)) {
      const populatedCoupons = await Promise.all(
        rawAgentCoupons.map(async (c: any) => {
          let usedByInfo = null;
          if (c.usedBy) {
            try {
              const user = await User.findById(c.usedBy, 'name email').lean();
              if (user) {
                usedByInfo = { _id: String((user as any)._id), name: (user as any).name, email: (user as any).email };
              }
            } catch {
              // user may have been deleted
            }
          }
          return {
            code: c.code,
            status: c.status,
            generatedAt: c.generatedAt,
            expiresAt: c.expiresAt,
            usedBy: usedByInfo,
            usedAt: c.usedAt || null,
          };
        })
      );

      agentCouponsData = {
        coupons: populatedCoupons,
        available: populatedCoupons.filter((c) => c.status === 'available').length,
        used: populatedCoupons.filter((c) => c.status === 'used').length,
        expired: populatedCoupons.filter((c) => c.status === 'expired').length,
        canGenerateMore: populatedCoupons.filter((c) => c.status === 'available').length < 5,
      };
    }

    const agencyWithStats = {
      ...publicAgencyFields,
      ...(viewerRole ? { invitationCode, promotionCoupons, subscription } : {}),
      ...(agentCouponsData ? { agentCoupons: agentCouponsData } : {}),
      salesStats,
      totalProperties: activeProperties.length,
      totalAgents: agency.agents?.length || 0,
    };

    res.json({ agency: agencyWithStats, properties });
  } catch (error: any) {
    agencyLogger.error('❌ Get agency error:', error);
    agencyLogger.error('Stack trace:', error.stack);
    res.status(500).json({
      message: 'Error fetching agency',
      identifier: getParam(req, 'idOrSlug')
    });
  }
};

// @desc    Get featured agencies for rotation (homepage)
// @route   GET /api/agencies/featured/rotation
// @access  Public
export const getFeaturedAgencies = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {

    // Get current month to determine rotation
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth();

    // Get all featured agencies with agents populated
    const agencies = await Agency.find({ isFeatured: true })
      .populate('ownerId', 'name email phone avatarUrl avatarOptions gender')
      .populate('agents', '_id')
      .sort({ adRotationOrder: 1, createdAt: -1 })
      .lean();

    // Import Property model dynamically to avoid circular dependencies
    const Property = (await import('../../properties/models')).Property;

    // Calculate totalProperties for each agency
    const agenciesWithCounts = await Promise.all(
      agencies.map(async (agency: any) => {
        const agentIds = agency.agents?.map((agent: any) => agent._id) || [];
        const propertyCount = await Property.countDocuments({
          sellerId: { $in: agentIds },
          status: { $in: ['active', 'pending'] }
        });
        return {
          ...withoutMemberFields(agency),
          totalProperties: propertyCount,
          totalAgents: agency.agents?.length || 0,
        };
      })
    );

    // Rotate based on month
    const rotatedAgencies = [];
    const totalAgencies = agenciesWithCounts.length;

    if (totalAgencies > 0) {
      const startIndex = currentMonth % totalAgencies;
      const { limit: limitNum } = pagingOf(req.query, 5, 50);

      for (let i = 0; i < Math.min(limitNum, totalAgencies); i++) {
        const index = (startIndex + i) % totalAgencies;
        rotatedAgencies.push(agenciesWithCounts[index]);
      }
    }

    res.json({ agencies: rotatedAgencies });
  } catch (error: any) {
    agencyLogger.error('Get featured agencies error:', error);
    res.status(500).json({ message: 'Error fetching featured agencies' });
  }
};

// @desc    Get agency agents with subscription details
// @route   GET /api/agencies/:id/agents
// @access  Private (Agency owner)
export const getAgencyAgents = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id).populate('agents', 'name email phone avatarUrl avatarOptions gender subscription agency agentLicense');
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if user is the agency owner
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({
        message: 'Only agency owner can view agent details',
        code: 'OWNER_ONLY'
      });
      return;
    }

    // Map agents with details
    const agentsData = (agency.agents as any[]).map(agent => {
      const agentDetail = agency.agentDetails?.find(
        ad => String(ad.userId) === String(agent._id)
      );

      return {
        id: agent._id,
        name: agent.name,
        email: agent.email,
        phone: agent.phone,
        avatarUrl: agent.avatarUrl,
        subscription: {
          tier: agent.subscription?.tier,
          status: agent.subscription?.status,
          listingsLimit: agent.subscription?.listingsLimit,
          activeListingsCount: agent.subscription?.activeListingsCount,
          expiresAt: agent.subscription?.expiresAt,
        },
        license: agent.agentLicense ? {
          number: agent.agentLicense.number,
          country: agent.agentLicense.country,
          status: agent.agentLicense.status,
          isVerified: agent.agentLicense.isVerified,
        } : null,
        joinedAt: agentDetail?.joinedAt,
        couponCode: agentDetail?.couponCode,
        isActive: agentDetail?.isActive ?? true,
      };
    });

    res.status(200).json({
      count: agentsData.length,
      agents: agentsData,
    });
  } catch (error: any) {
    agencyLogger.error('Get agency agents error:', error);
    res.status(500).json({
      message: 'Error fetching agents',
    });
  }
};

// @desc    Get top N agencies by score (leaderboard)
// @route   GET /api/agencies/leaderboard
// @access  Public
export const getTopAgencies = async (req: Request, res: Response): Promise<void> => {
  try {
    const limitNum = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const agencies = await Agency.find({})
      // A public list: no e-mail addresses.
      .populate('ownerId', 'name')
      .populate('agents', 'name avatarUrl avatarOptions gender')
      .sort({ score: -1, isFeatured: -1 })
      .limit(limitNum)
      .lean();

    const Property = (await import('../../properties/models')).Property;

    // Include owner + all agents as seller IDs (mirrors agency detail logic)
    const allSellerIds = agencies.flatMap((agency: any) => {
      const ownerIds = agency.ownerId?._id ? [agency.ownerId._id] : [];
      const agentIds = agency.agents?.map((agent: any) => agent._id) || [];
      return [...ownerIds, ...agentIds];
    });

    const propertyCounts = await Property.aggregate([
      {
        $match: {
          sellerId: { $in: allSellerIds },
          status: { $in: ['active', 'pending'] },
        },
      },
      { $group: { _id: '$sellerId', count: { $sum: 1 } } },
    ]);
    const countBySeller = new Map(
      propertyCounts.map((pc: { _id: unknown; count: number }) => [String(pc._id), pc.count])
    );
    const agenciesWithCounts = agencies.map((agency: any) => {
      const sellerIds = [
        ...(agency.ownerId?._id ? [agency.ownerId._id] : []),
        ...(agency.agents?.map((agent: any) => agent._id) || []),
      ];
      const totalProperties = sellerIds.reduce(
        (sum: number, id: unknown) => sum + (countBySeller.get(String(id)) || 0), 0
      );
      return { ...(withoutMemberFields(agency) as typeof agency), totalProperties, totalAgents: agency.agents?.length || 0 };
    });

    // Re-sort after computing live totalProperties so tiebreaks favour agencies with more listings
    agenciesWithCounts.sort((a: any, b: any) => {
      const scoreDiff = (b.score || 0) - (a.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (b.totalProperties || 0) - (a.totalProperties || 0);
    });

    res.json({ agencies: agenciesWithCounts.map(withPublicIds) });
  } catch (error: any) {
    agencyLogger.error('Get top agencies error:', error);
    res.status(500).json({ message: 'Error fetching leaderboard' });
  }
};
