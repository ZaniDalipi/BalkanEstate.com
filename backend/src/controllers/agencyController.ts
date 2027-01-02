import { Request, Response } from 'express';
import { pagingOf } from '../utils/paging';
import mongoose from 'mongoose';
import { escapeRegex } from '../utils/escapeRegex';
import { agencyFilter, agencyText, ranksAgencies, searchAgencies } from '../modules/directory';
import Agency from '../models/Agency';
import User, { IUser } from '../models/User';
import Agent from '../models/Agent';
import Property from '../models/Property';
import { geocodeAgency } from '../services/geocodingService';
import { uploadImage, deleteImage, isMediaStorageConfigured, mediaStorageNotConfiguredMessage } from '../services/mediaService';
import { generateSecureAgentId } from '../utils/secureRandom';
import { getParam, getObjectIdParam, isValidObjectId } from '../utils/validateParams';
import { isWholeAgencySlug, newAgencySlug } from '../utils/agencySlug';

import PromotionCoupon from '../models/PromotionCoupon';
import { agencyCouponPool, type CouponPool } from '../modules/promotions';
import { agencyLogger } from '../utils/logger';
import { phoneProblem } from '../modules/identity';
import { answerAppError } from '../shared/http';
import {
  agencyByInvitationCode, agencyContactProblem, agencyRoleOf, isManager, readInvitationCode, usePoolCoupon, withoutMemberFields,
} from '../modules/agencyAccess';
import { shownAchievements, type AchievementRecord } from '../modules/achievements';
import { openAgency } from '../modules/agencies';
import { agencyYearFor } from '../modules/billing';
import { startFeatured } from '../modules/promotions';
import { PUBLIC_STATUSES } from '../modules/properties';
import { sanitizeProperty } from '../utils/responseSanitizer';
import { calcAgencyScoreBreakdown } from '../utils/scoringUtils';
import { isWebAddress } from '../shared/validation';

// Helper function to generate unique Agent ID using secure random
function generateAgentId(): string {
  return generateSecureAgentId().replace('AG-', 'AGT-');
}

// @desc    Create agency profile (Enterprise tier only)
// @route   POST /api/agencies
// @access  Private
export const createAgency = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;
    const user = await User.findById(String(currentUser._id));

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if agency already exists for this user
    const existingAgency = await Agency.findOne({ ownerId: user._id });
    if (existingAgency) {
      res.status(400).json({ message: 'Agency profile already exists for this user' });
      return;
    }

    const wrongPhone = phoneProblem(req.body.phone);
    if (wrongPhone) {
      res.status(400).json({ message: wrongPhone, field: 'phone' });
      return;
    }

    // Until when the agency runs: a paid plan, or the free first year, which starts once per account
    const { expiresAt: subscriptionExpiresAt } = await agencyYearFor(String(user._id));

    // Geocode the agency address automatically
    // Only geocode if we have at least city and country (for precision)
    const coordinates = await geocodeAgency({
      address: req.body.address,
      city: req.body.city,
      country: req.body.country,
    });

    // Whitelist allowed fields to prevent mass assignment attacks
    // (e.g., attacker setting isFeatured, verified, admins, etc.)
    const agencyData = {
      name: req.body.name,
      description: req.body.description,
      email: req.body.email,
      phone: req.body.phone,
      address: req.body.address,
      city: req.body.city,
      country: req.body.country,
      zipCode: req.body.zipCode,
      website: req.body.website,
      registrationNumber: req.body.registrationNumber,
      specialties: req.body.specialties,
      certifications: req.body.certifications,
      languages: req.body.languages,
      licenseNumber: req.body.licenseNumber,
      yearsInBusiness: req.body.yearsInBusiness ? Number(req.body.yearsInBusiness) : undefined,
      businessHours: req.body.businessHours,
      facebookUrl: req.body.facebookUrl,
      instagramUrl: req.body.instagramUrl,
      linkedinUrl: req.body.linkedinUrl,
      twitterUrl: req.body.twitterUrl,
      ownerId: user._id,
      agents: [user._id],
      admins: [user._id],
      isFeatured: false,
      totalAgents: 1,
      // Add geocoded coordinates (will be undefined if geocoding failed)
      ...(coordinates.lat && coordinates.lng && {
        lat: coordinates.lat,
        lng: coordinates.lng,
      }),
    };

    agencyLogger.info(`📍 Creating agency with coordinates:`, coordinates.lat ? `${coordinates.lat}, ${coordinates.lng}` : 'No coordinates');

    // Use constructor + save() pattern to allow pre-save hook to generate slug and invitationCode
    const agency = new Agency(agencyData);
    await agency.save();

    // The agency's plan, its codes and the owner's plan. What the owner pays for already is not touched.
    const { codes, emailSent } = await openAgency(agency, user, subscriptionExpiresAt);

    // Create or update Agent profile for the agency owner
    const licenseNumber = req.body.licenseNumber || `LIC-${Date.now()}`;
    let agentProfile = await Agent.findOne({ userId: user._id });

    // Use provided languages or default to English
    const agentLanguages = req.body.languages && req.body.languages.length > 0 ? req.body.languages : ['English'];

    if (agentProfile) {
      // Update existing agent profile with new agency
      agentProfile.agencyId = agency._id as mongoose.Types.ObjectId;
      agentProfile.agencyName = agency.name;
      agentProfile.licenseNumber = licenseNumber;
      agentProfile.languages = agentLanguages;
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
        languages: agentLanguages,
      });
      // Created new agent profile
    }

    // Update user with agent ID
    user.agentId = agentProfile.agentId;
    await user.save();

    // Agency created successfully

    // Automatically start 7-day free trial for featured listing
    let trialStarted = false;
    let trialSubscription = null;

    try {
      trialSubscription = await startFeatured({
        agencyId: String(agency._id), userId: String(user._id), interval: '7days', startTrial: true,
      });
      trialStarted = true;
      const { isFeatured, featuredStartDate, featuredEndDate } = (await Agency.findById(agency._id).lean()) ?? agency;
      agency.set({ isFeatured, featuredStartDate, featuredEndDate });
      agencyLogger.info(`🎁 Automatically started 7-day free featured trial for agency ${agency.name}`);
    } catch (trialError) {
      agencyLogger.warn('Free featured trial not started:', trialError instanceof Error ? trialError.message : trialError);
      // Don't fail agency creation if trial fails
    }

    res.status(201).json({
      agency,
      agent: agentProfile,
      freeTrial: trialStarted
        ? {
            active: true,
            subscription: trialSubscription,
            message: '🎉 Your agency has been featured for 7 days free!',
          }
        : undefined,
      agentCoupons: {
        generated: true,
        count: codes.length,
        codes: codes.map(({ code, expiresAt }) => ({ code, expiresAt })),
        emailSent,
        message: `🎟️ ${codes.length} agent registration codes generated! Check your email or the codes below.`,
      },
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    agencyLogger.error('Create agency error:', error);

    // Handle MongoDB duplicate key errors with specific messages
    if (error.code === 11000) {
      const keyPattern = error.keyPattern || {};
      const field = Object.keys(keyPattern)[0] || '';

      if (field === 'slug') {
        res.status(400).json({
          message: 'An agency with this name already exists in this country. Please choose a different agency name.',
          code: 'DUPLICATE_AGENCY_NAME',
        });
      } else if (field === 'ownerId') {
        res.status(400).json({
          message: 'You already have an agency profile associated with your account.',
          code: 'AGENCY_ALREADY_EXISTS',
        });
      } else if (field === 'invitationCode') {
        res.status(400).json({
          message: 'Could not generate a unique invitation code. Please try again.',
          code: 'DUPLICATE_INVITATION_CODE',
        });
      } else {
        res.status(400).json({
          message: 'An agency with this information already exists. Please check your details and try again.',
          code: 'DUPLICATE_KEY',
        });
      }
      return;
    }

    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e: any) => e.message).join(', ');
      res.status(400).json({
        message: `Validation failed: ${messages}`,
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    res.status(500).json({ message: 'Error creating agency. Please try again.' });
  }
};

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
    const ranks = ranksAgencies(req.query.sort);

    if (ranks) {
      // The directory page: a place finds only the agencies there
      Object.assign(filter, await agencyFilter(req.query));
    } else if (search && typeof search === 'string' && search.trim()) {
      // Universal search - searches across multiple fields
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
    const ranked = ranks ? await searchAgencies(req.query.sort, filter, skip, limitNum) : null;

    const found = await Agency.find(ranked ? { _id: { $in: ranked.ids } } : filter)
      .populate('ownerId', 'name avatarUrl avatarOptions gender')
      .populate('agents', 'name avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
      .populate('admins', 'name avatarUrl avatarOptions gender')
      .sort({ score: -1, isFeatured: -1, _id: -1 })
      .skip(ranked ? 0 : skip)
      .limit(limitNum)
      .lean(); // Use lean() for better performance when we don't need document methods
    const place = new Map(ranked?.ids.map((id, index) => [id, index]));
    const agencies = ranked ? found.sort((a, b) => (place.get(String(a._id)) ?? 0) - (place.get(String(b._id)) ?? 0)) : found;

    // Import Property model at the top if not already imported
    const Property = (await import('../models/Property')).default;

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

    if (isValidObjectId(identifier)) {
      lookupMethod = 'ID';
      agencyLogger.info(`🔑 Attempting lookup by ObjectId: ${identifier}`);
      agency = await Agency.findById(identifier)
        .populate('ownerId', 'name avatarUrl avatarOptions gender')
        .populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
        .populate('admins', 'name avatarUrl avatarOptions gender');
    }

    if (!agency) {
      lookupMethod = 'slug';
      const slugLower = identifier.toLowerCase();
      agencyLogger.info(`🏷️  Attempting lookup by slug: ${slugLower}`);
      agency = await Agency.findOne({ slug: slugLower })
        .populate('ownerId', 'name avatarUrl avatarOptions gender')
        .populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
        .populate('admins', 'name avatarUrl avatarOptions gender');
    }

    // If not found and slug contains forward slash, try converting to comma format for backward compatibility
    if (!agency && identifier.includes('/')) {
      lookupMethod = 'slug (legacy format)';
      const legacySlug = identifier.toLowerCase().replace('/', ',');
      agencyLogger.info(`🏷️  Attempting lookup by legacy slug format: ${legacySlug}`);
      agency = await Agency.findOne({ slug: legacySlug })
        .populate('ownerId', 'name avatarUrl avatarOptions gender')
        .populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName licenseNumber agentId city country stats.activeListings stats.totalSalesValue stats.propertiesSold stats.rating')
        .populate('admins', 'name avatarUrl avatarOptions gender');
    }

    if (!agency) {
      agencyLogger.error(`❌ Agency not found for identifier: ${identifier}`);
      res.status(404).json({
        message: 'Agency not found',
      });
      return;
    }

    agencyLogger.info(`✅ Agency found via ${lookupMethod}: ${agency.name} (ID: ${agency._id})`);

    // An agency saved without a whole address gets one now, so its page can move to it.
    // The page still opens by id when that fails.
    if (!isWholeAgencySlug(agency.slug)) {
      try {
        const slug = await newAgencySlug(Agency, agency);
        await Agency.updateOne({ _id: agency._id }, { $set: { slug } });
        agency.slug = slug;
      } catch (slugError) {
        agencyLogger.error(`Could not give agency ${agency._id} an address:`, slugError);
      }
    }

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
        status: { $in: [...PUBLIC_STATUSES] }, // On offer, sold and rented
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
          ...sanitizeProperty(prop, 'list'),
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
      achievements: shownAchievements(agencyFields.achievements as unknown as AchievementRecord[]),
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

// @desc    Update agency profile
// @route   PUT /api/agencies/:id
// @access  Private
export const updateAgency = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if user is owner or admin
    const userId = String((req.user as IUser)._id);
    const isOwner = agency.ownerId.toString() === userId;
    const isAdmin = agency.admins && agency.admins.some(adminId => adminId.toString() === userId);

    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: 'Not authorized to update this agency. Only the owner or agency admins can edit.' });
      return;
    }

    // Whitelist of updatable fields - prevents overwriting protected fields
    const {
      name, description, website, phone, email, address,
      city, country, zipCode, lat, lng,
      facebookUrl, instagramUrl, linkedinUrl, twitterUrl,
      yearsInBusiness, specialties, registrationNumber,
      certifications, languages, businessHours,
      coverGradient, coverImage,
      logoPosition, coverPosition,
    } = req.body;

    // Validation
    if (name !== undefined) {
      const trimmed = typeof name === 'string' ? name.trim() : '';
      if (!trimmed) {
        res.status(400).json({ message: 'Agency name is required' });
        return;
      }
      if (trimmed.length > 200) {
        res.status(400).json({ message: 'Agency name must be under 200 characters' });
        return;
      }
    }

    const contactProblem = agencyContactProblem({ name, email, phone }, agency);
    if (contactProblem) {
      res.status(400).json(contactProblem);
      return;
    }

    if (description !== undefined && typeof description === 'string' && description.length > 5000) {
      res.status(400).json({ message: 'Description must be under 5000 characters' });
      return;
    }

    // Validate URL fields
    const urlFields: Record<string, string | undefined> = { website, facebookUrl, instagramUrl, linkedinUrl, twitterUrl };
    for (const [fieldName, value] of Object.entries(urlFields)) {
      if (!isWebAddress(value)) {
        res.status(400).json({ field: fieldName, message: `Invalid URL for ${fieldName}` });
        return;
      }
    }

    // Validate coordinates
    if (lat !== undefined && lat !== null && lat !== 0) {
      const latNum = Number(lat);
      if (isNaN(latNum) || latNum < -90 || latNum > 90) {
        res.status(400).json({ message: 'Latitude must be between -90 and 90' });
        return;
      }
    }
    if (lng !== undefined && lng !== null && lng !== 0) {
      const lngNum = Number(lng);
      if (isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
        res.status(400).json({ message: 'Longitude must be between -180 and 180' });
        return;
      }
    }

    // Apply only whitelisted fields
    if (name !== undefined) agency.name = name.trim();
    if (description !== undefined) agency.description = description;
    if (website !== undefined) agency.website = website;
    if (email !== undefined) agency.email = email;
    if (city !== undefined) agency.city = city;
    if (country !== undefined) agency.country = country;
    if (zipCode !== undefined) agency.zipCode = zipCode;
    if (lat !== undefined) agency.lat = Number(lat);
    if (lng !== undefined) agency.lng = Number(lng);
    if (facebookUrl !== undefined) agency.facebookUrl = facebookUrl;
    if (instagramUrl !== undefined) agency.instagramUrl = instagramUrl;
    if (linkedinUrl !== undefined) agency.linkedinUrl = linkedinUrl;
    if (twitterUrl !== undefined) agency.twitterUrl = twitterUrl;
    if (yearsInBusiness !== undefined) agency.yearsInBusiness = Number(yearsInBusiness);
    if (specialties !== undefined) agency.specialties = specialties;
    if (registrationNumber !== undefined) (agency as any).registrationNumber = typeof registrationNumber === 'string' ? registrationNumber.trim() : registrationNumber;
    if (certifications !== undefined) agency.certifications = certifications;
    if (languages !== undefined) agency.languages = languages;
    if (businessHours !== undefined) agency.businessHours = businessHours;
    if (coverGradient !== undefined) (agency as any).coverGradient = coverGradient;
    if (coverImage !== undefined) (agency as any).coverImage = coverImage;
    if (logoPosition !== undefined && typeof logoPosition === 'object') {
      const rawLx = Number(logoPosition.x);
      const rawLy = Number(logoPosition.y);
      const lx = Math.max(0, Math.min(100, isNaN(rawLx) ? 50 : rawLx));
      const ly = Math.max(0, Math.min(100, isNaN(rawLy) ? 50 : rawLy));
      (agency as any).logoPosition = { x: lx, y: ly };
    }
    if (coverPosition !== undefined && typeof coverPosition === 'object') {
      const rawCx = Number(coverPosition.x);
      const rawCy = Number(coverPosition.y);
      const cx = Math.max(0, Math.min(100, isNaN(rawCx) ? 50 : rawCx));
      const cy = Math.max(0, Math.min(100, isNaN(rawCy) ? 50 : rawCy));
      (agency as any).coverPosition = { x: cx, y: cy };
    }

    // Handle invitation code regeneration
    if (req.body.generateInvitationCode) {
      const { generateSecureRandomString } = await import('../utils/secureRandom');
      const randomCode = generateSecureRandomString(6);
      const nameCode = agency.name.replace(/[^a-zA-Z0-9]/g, '').substring(0, 6).toUpperCase();
      agency.invitationCode = `AGY-${nameCode}-${randomCode}`;
    }

    // Handle encrypted fields - force mark as modified so the encryption
    // pre-save hook re-encrypts them (after post-findOne decryption,
    // isModified() may return false for unchanged values)
    if (phone !== undefined) {
      agency.phone = phone;
      agency.markModified('phone');
    }
    if (address !== undefined) {
      agency.address = address;
      agency.markModified('address');
    }

    await agency.save();

    await agency.populate('ownerId', 'name email phone avatarUrl avatarOptions gender');
    await agency.populate('agents', 'name email phone avatarUrl avatarOptions gender role agencyName');

    res.json({ agency });
  } catch (error: any) {
    agencyLogger.error('Update agency error:', error);

    // Handle specific Mongoose errors with descriptive messages
    if (error.code === 11000) {
      res.status(409).json({ message: 'An agency with this name or slug already exists' });
    } else if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map((e: any) => e.message);
      res.status(400).json({ message: messages.join('. ') });
    } else {
      res.status(500).json({ message: 'Error updating agency' });
    }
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
      .populate('ownerId', 'name avatarUrl avatarOptions gender')
      .populate('agents', '_id')
      .sort({ adRotationOrder: 1, createdAt: -1 })
      .lean();

    // Import Property model dynamically to avoid circular dependencies
    const Property = (await import('../models/Property')).default;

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

// @desc    Upload agency logo
// @route   POST /api/agencies/:id/upload-logo
// @access  Private
export const uploadAgencyLogo = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    if (!isMediaStorageConfigured()) {
      agencyLogger.error(mediaStorageNotConfiguredMessage());
      res.status(500).json({ message: 'Image upload service not configured' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    // Check ownership or admin status
    const isOwner = agency.ownerId.toString() === userId;
    const isAdmin = agency.admins && agency.admins.some(adminId => adminId.toString() === userId);

    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: 'Not authorized to update this agency' });
      return;
    }

    agencyLogger.info('Uploading logo for agency:', agency._id);

    // Delete old logo if exists
    if (agency.logoPublicId) {
      try {
        await deleteImage(agency.logoPublicId);
      } catch (deleteError) {
        agencyLogger.info('Could not delete old logo:', deleteError);
      }
    }

    // Upload logo using the media service
    // Path: balkan-estate/agencies/{agencyId}/logo/
    const uploadResult = await uploadImage(req.file.buffer, {
      userId,
      agencyId: String(agency._id),
      type: 'agency-logo',
      maxWidth: 400,
      maxHeight: 400,
    });

    // Update agency with new logo URL and publicId
    agency.logo = uploadResult.url;
    agency.logoPublicId = uploadResult.publicId;
    await agency.save();

    agencyLogger.info('✅ Logo uploaded successfully:', uploadResult.url);

    res.json({ logo: uploadResult.url, agency });
  } catch (error: any) {
    agencyLogger.error('Upload agency logo error:', error);
    res.status(500).json({ message: 'Error uploading logo' });
  }
};

// @desc    Upload agency cover image
// @route   POST /api/agencies/:id/upload-cover
// @access  Private
export const uploadAgencyCover = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    if (!req.file) {
      res.status(400).json({ message: 'No file uploaded' });
      return;
    }

    if (!isMediaStorageConfigured()) {
      agencyLogger.error(mediaStorageNotConfiguredMessage());
      res.status(500).json({ message: 'Image upload service not configured' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    const userId = String((req.user as IUser)._id);

    // Check ownership or admin status
    const isOwner = agency.ownerId.toString() === userId;
    const isAdmin = agency.admins && agency.admins.some(adminId => adminId.toString() === userId);

    if (!isOwner && !isAdmin) {
      res.status(403).json({ message: 'Not authorized to update this agency' });
      return;
    }

    agencyLogger.info('Uploading cover for agency:', agency._id);

    // Delete old cover if exists
    if (agency.coverImagePublicId) {
      try {
        await deleteImage(agency.coverImagePublicId);
      } catch (deleteError) {
        agencyLogger.info('Could not delete old cover:', deleteError);
      }
    }

    // Upload cover using the media service
    // Path: balkan-estate/agencies/{agencyId}/cover/
    const uploadResult = await uploadImage(req.file.buffer, {
      userId,
      agencyId: String(agency._id),
      type: 'agency-cover',
      maxWidth: 1920,
      maxHeight: 600,
    });

    // Update agency with new cover URL and publicId
    agency.coverImage = uploadResult.url;
    agency.coverImagePublicId = uploadResult.publicId;
    await agency.save();

    agencyLogger.info('✅ Cover uploaded successfully:', uploadResult.url);

    res.json({ coverImage: uploadResult.url, agency });
  } catch (error: any) {
    agencyLogger.error('Upload agency cover error:', error);
    res.status(500).json({ message: 'Error uploading cover image' });
  }
};

// @desc    Verify invitation code for an agency
// @route   POST /api/agencies/:id/verify-code
// @access  Private
export const verifyInvitationCode = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const code = await readInvitationCode(req.body?.code, req.user?._id);

    // Find the agency by ID
    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ valid: false, message: 'Agency not found' });
      return;
    }

    // Compare the invitation codes (case-insensitive)
    const isValid = agency.invitationCode &&
                    agency.invitationCode.toUpperCase() === code;

    if (isValid) {
      agencyLogger.info(`✅ Valid invitation code for agency: ${agency.name}`);
      res.json({ valid: true, message: 'Invitation code is valid' });
    } else {
      agencyLogger.info(`❌ Invalid invitation code for agency: ${agency.name}`);
      res.json({ valid: false, message: 'Invalid invitation code' });
    }
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    agencyLogger.error('Verify invitation code error:', error);
    res.status(500).json({ valid: false, message: 'Error verifying invitation code' });
  }
};

// @desc    Find agency by invitation code
// @route   POST /api/agencies/find-by-code
// @access  Private
export const findAgencyByInvitationCode = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = await agencyByInvitationCode(req.body?.code, req.user?._id);

    if (!agency) {
      res.status(404).json({ message: 'Invalid invitation code. Please check and try again.' });
      return;
    }

    agencyLogger.info(`✅ Found agency: ${agency.name} (${agency._id})`);

    res.json({
      success: true,
      agency: {
        _id: agency._id,
        name: agency.name,
        description: agency.description,
        city: agency.city,
        country: agency.country,
        slug: agency.slug,
        logo: agency.logo,
        coverImage: agency.coverImage,
        totalAgents: agency.totalAgents || 0,
      }
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    agencyLogger.error('Find agency by invitation code error:', error);
    res.status(500).json({ message: 'Error looking up agency' });
  }
};

// @desc    Add admin to agency
// @route   POST /api/agencies/:id/admins
// @access  Private (Owner only)
export const addAgencyAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { userId } = req.body;
    const currentUser = req.user as IUser;

    if (!userId) {
      res.status(400).json({ message: 'User ID is required' });
      return;
    }

    // Find the agency
    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if current user is the owner
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({ message: 'Only the agency owner can add admins' });
      return;
    }

    // Check if user is already an admin
    if (agency.admins && agency.admins.some(adminId => String(adminId) === String(userId))) {
      res.status(400).json({ message: 'User is already an admin' });
      return;
    }

    // Check if user is an agent in this agency
    if (!agency.agents.some(agentId => String(agentId) === String(userId))) {
      res.status(400).json({ message: 'User must be an agent in this agency to become an admin' });
      return;
    }

    // Add user to admins array
    if (!agency.admins) {
      agency.admins = [];
    }
    agency.admins.push(userId as unknown as mongoose.Types.ObjectId);
    await agency.save();

    agencyLogger.info(`✅ Added admin to agency: ${agency.name}`);
    res.json({ message: 'Admin added successfully', agency });
  } catch (error: any) {
    agencyLogger.error('Add agency admin error:', error);
    res.status(500).json({ message: 'Error adding admin' });
  }
};

// @desc    Remove admin from agency
// @route   DELETE /api/agencies/:id/admins/:userId
// @access  Private (Owner only)
export const removeAgencyAdmin = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;
    const currentUser = req.user as IUser;

    // Find the agency
    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if current user is the owner
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({ message: 'Only the agency owner can remove admins' });
      return;
    }

    // Check if user is an admin
    if (!agency.admins || !agency.admins.some(adminId => String(adminId) === String(userId))) {
      res.status(400).json({ message: 'User is not an admin' });
      return;
    }

    // Remove user from admins array
    agency.admins = agency.admins.filter(adminId => String(adminId) !== String(userId));
    await agency.save();

    agencyLogger.info(`✅ Removed admin from agency: ${agency.name}`);
    res.json({ message: 'Admin removed successfully', agency });
  } catch (error: any) {
    agencyLogger.error('Remove agency admin error:', error);
    res.status(500).json({ message: 'Error removing admin' });
  }
};

// @desc    Get agency coupon status (agent coupons + promotion coupons)
// @route   GET /api/agencies/:id/coupons
// @access  Private (Agency owner and agents)
export const getAgencyCoupons = async (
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

    const agency = await Agency.findById(id);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if user is owner or agent of this agency
    const isOwner = String(agency.ownerId) === String(currentUser._id);
    const isAgent = agency.agents.some(id => String(id) === String(currentUser._id));

    if (!isOwner && !isAgent) {
      res.status(403).json({
        message: 'Access denied. Only agency owner and agents can view coupons.',
        code: 'ACCESS_DENIED'
      });
      return;
    }

    // Refresh promotion coupons if needed
    agency.refreshPromotionCoupons();
    await agency.save();

    // Get agent coupons (only show to owner) with user details for used coupons
    let agentCoupons = null;
    if (isOwner) {
      // Get user IDs from used coupons
      const usedByIds = agency.agentCoupons
        .filter(c => c.status === 'used' && c.usedBy)
        .map(c => c.usedBy);

      // Fetch user details for those who used coupons
      const usersMap = new Map();
      if (usedByIds.length > 0) {
        const users = await User.find({ _id: { $in: usedByIds } }).select('name email');
        users.forEach(user => {
          usersMap.set(String(user._id), { name: user.name, email: user.email });
        });
      }

      agentCoupons = agency.agentCoupons.map(c => ({
        code: c.code,
        status: c.status,
        generatedAt: c.generatedAt,
        expiresAt: c.expiresAt,
        usedBy: c.usedBy ? usersMap.get(String(c.usedBy)) : null,
        usedAt: c.usedAt,
      }));
    }

    let pool: CouponPool = { monthly: agency.promotionCoupons.monthly, available: agency.promotionCoupons.available, used: agency.promotionCoupons.used };

    // Fetch actual promotion coupon codes for the agency owner
    // These are visible to all agency members (owner + agents)
    const ownerId = String(agency.ownerId);
    let promotionCouponCodes: Array<{
      code: string;
      tier: string;
      status: string;
      validFrom: Date;
      validUntil: Date;
      used: boolean;
      usedAt?: Date;
      usedBy?: { name: string; email: string } | null;
    }> = [];

    try {
      pool = await agencyCouponPool(agency);

      const coupons = await PromotionCoupon.find({
        $or: [
          { generatedForUserId: new mongoose.Types.ObjectId(ownerId) },
          { notes: { $regex: `userId:${ownerId}`, $options: 'i' } },
        ],
      }).sort({ createdAt: -1 }).limit(50);

      // Collect user IDs from usage history for name lookup
      const couponUserIds = new Set<string>();
      for (const c of coupons) {
        for (const usage of c.usageHistory || []) {
          couponUserIds.add(String(usage.userId));
        }
      }
      const couponUsersMap = new Map<string, { name: string; email: string }>();
      if (couponUserIds.size > 0) {
        const couponUsers = await User.find({ _id: { $in: Array.from(couponUserIds) } }).select('name email');
        couponUsers.forEach(u => couponUsersMap.set(String(u._id), { name: u.name, email: u.email }));
      }

      promotionCouponCodes = coupons
        .map(c => {
          const isUsed = c.currentTotalUses > 0 || (c.maxTotalUses && c.currentTotalUses >= c.maxTotalUses);
          const isExpired = c.status === 'expired' || new Date(c.validUntil) < new Date();
          const lastUsage = c.usageHistory?.[c.usageHistory.length - 1];

          return {
            code: c.code,
            tier: c.applicableTiers?.[0] || 'featured',
            status: (isUsed ? 'used' : isExpired ? 'expired' : 'available') as string,
            validFrom: c.validFrom,
            validUntil: c.validUntil,
            used: !!isUsed,
            usedAt: lastUsage?.usedAt,
            usedBy: lastUsage?.userId ? couponUsersMap.get(String(lastUsage.userId)) || null : null,
          };
        })
        // Once coupons expire, replace them with the newest ones: hide expired codes
        // so only the latest active (available/used) codes are shown.
        .filter(c => c.status !== 'expired');
    } catch (err) {
      agencyLogger.error('Error fetching promotion coupon codes:', err);
    }

    res.status(200).json({
      subscription: {
        status: agency.subscription.status,
        expiresAt: agency.subscription.expiresAt,
        isActive: agency.isSubscriptionActive(),
      },
      agentCoupons: agentCoupons ? {
        coupons: agentCoupons,
        available: agentCoupons.filter(c => c.status === 'available').length,
        used: agentCoupons.filter(c => c.status === 'used').length,
        expired: agentCoupons.filter(c => c.status === 'expired').length,
        canGenerateMore: agency.canGenerateMoreCoupons(),
      } : null,
      promotionCoupons: {
        ...pool,
        lastRefresh: agency.promotionCoupons.lastRefresh,
        codes: promotionCouponCodes,
      },
    });
  } catch (error: any) {
    agencyLogger.error('Get agency coupons error:', error);
    res.status(500).json({
      message: 'Error fetching coupons',
    });
  }
};

// @desc    Use promotion coupon (agency-wide pool)
// @route   POST /api/agencies/:id/coupons/use-promotion
// @access  Private (Agency owner and agents)
export const usePromotionCoupon = async (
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
    const { propertyId } = req.body;

    if (!propertyId || typeof propertyId !== 'string' || !mongoose.isValidObjectId(propertyId)) {
      res.status(400).json({
        message: 'Property ID is required',
        code: 'MISSING_PROPERTY_ID'
      });
      return;
    }

    const agency = await Agency.findById(id);
    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Check if user is owner or agent of this agency
    const isOwner = String(agency.ownerId) === String(currentUser._id);
    const isAgent = agency.agents.some(id => String(id) === String(currentUser._id));

    if (!isOwner && !isAgent) {
      res.status(403).json({
        message: 'Only agency owner and agents can use promotion coupons',
        code: 'ACCESS_DENIED'
      });
      return;
    }

    // Check if agency subscription is active
    if (!agency.isSubscriptionActive()) {
      res.status(403).json({
        message: 'Agency subscription must be active to use promotion coupons',
        code: 'SUBSCRIPTION_INACTIVE'
      });
      return;
    }

    const pool = await usePoolCoupon(agency, propertyId);
    agencyLogger.info(`✅ Agency ${agency.name} used promotion coupon for property ${propertyId} (${pool.available}/${pool.monthly} remaining)`);

    res.status(200).json({
      message: 'Promotion coupon applied successfully',
      propertyId,
      promotionCoupons: { available: pool.available, used: pool.used, monthly: pool.monthly },
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    agencyLogger.error('Use promotion coupon error:', error);
    res.status(500).json({
      message: 'Error using promotion coupon',
    });
  }
};

// @desc    Send promotion coupons summary email to agency owner
// @route   POST /api/agencies/:id/coupons/send-promotion-email
// @access  Private (Agency owner)
export const sendPromotionCouponsEmailEndpoint = async (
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

    const agency = await Agency.findById(id);

    if (!agency) {
      res.status(404).json({ message: 'Agency not found' });
      return;
    }

    // Only agency owner can send this email
    if (String(agency.ownerId) !== String(currentUser._id)) {
      res.status(403).json({ message: 'Only the agency owner can request this email' });
      return;
    }

    const user = await User.findById(String(currentUser._id));
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const promotionCoupons = agency.promotionCoupons || { monthly: 0, available: 0, used: 0 };

    // Fetch active coupon codes for this user to include in the email
    const PromotionCoupon = (await import('../models/PromotionCoupon')).default;
    const activeCoupons = await PromotionCoupon.find({
      generatedForUserId: currentUser._id,
      status: 'active',
      validUntil: { $gte: new Date() },
    }).lean();
    const couponCodes = activeCoupons.map((c: any) => ({
      tier: (c.applicableTiers?.[0] || 'featured') as 'highlight' | 'premium' | 'featured',
      code: c.code,
    }));

    const { sendPromotionCouponsEmail } = await import('../services/emailService');
    await sendPromotionCouponsEmail({
      email: user.email,
      ownerName: user.name || 'Agency Owner',
      agencyName: agency.name,
      promotionCoupons: {
        monthly: promotionCoupons.monthly,
        available: promotionCoupons.available,
        used: promotionCoupons.used,
      },
      couponCodes,
    });

    agencyLogger.info(`📧 Promotion coupons email sent to ${user.email} for agency ${agency.name}`);
    res.json({ message: 'Promotion coupons email sent successfully' });
  } catch (error) {
    agencyLogger.error('Error sending promotion coupons email:', error);
    res.status(500).json({ message: 'Failed to send promotion coupons email' });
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
      .populate('ownerId', 'name email')
      .populate('agents', 'name email avatarUrl avatarOptions gender')
      .sort({ score: -1, isFeatured: -1 })
      .limit(limitNum)
      .lean();

    const Property = (await import('../models/Property')).default;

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
      return { ...withoutMemberFields(agency), totalProperties, totalAgents: agency.agents?.length || 0 };
    });

    // Re-sort after computing live totalProperties so tiebreaks favour agencies with more listings
    agenciesWithCounts.sort((a: any, b: any) => {
      const scoreDiff = (b.score || 0) - (a.score || 0);
      if (scoreDiff !== 0) return scoreDiff;
      return (b.totalProperties || 0) - (a.totalProperties || 0);
    });

    res.json({ agencies: agenciesWithCounts });
  } catch (error: any) {
    agencyLogger.error('Get top agencies error:', error);
    res.status(500).json({ message: 'Error fetching leaderboard' });
  }
};

// @desc    Recompute and persist scores for all agencies (admin backfill)
// @route   POST /api/agencies/admin/recompute-scores
// @access  Private (admin only — validate req.user.role)
export const recomputeAgencyScores = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user || !['admin', 'super_admin'].includes((req.user as IUser).role)) {
      res.status(403).json({ message: 'Admin access required' });
      return;
    }
    const agencies = await Agency.find({});
    const bulkOps = agencies.map((agency) => {
      const b = calcAgencyScoreBreakdown(agency);
      return {
        updateOne: {
          filter: { _id: agency._id },
          update: { $set: { score: b.total, scoreBreakdown: { listings: b.listings, team: b.team, experience: b.experience, featured: b.featured } } },
        },
      };
    });
    let updated = 0;
    if (bulkOps.length > 0) {
      const result = await Agency.bulkWrite(bulkOps);
      updated = result.modifiedCount;
    }
    res.json({ message: `Recomputed scores for ${updated} agencies` });
  } catch (error: any) {
    agencyLogger.error('Recompute agency scores error:', error);
    res.status(500).json({ message: 'Error recomputing scores' });
  }
};
