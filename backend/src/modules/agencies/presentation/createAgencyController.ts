import { startFeatured } from '../../promotions';
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Agency from '../infrastructure/models/Agency';
import { User, IUser } from '../../users/models';
import Agent from '../infrastructure/models/Agent';
import { Subscription, Product } from '../../billing/models';
import { geocodeAgency } from '../../geo';
import { ENTERPRISE_TIER_LIMITS } from '../../billing';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { generateAgentId } from '../domain/agentId';
import { answerAppError } from '../../../shared/http/coded';
import { agencyYearFor } from '../../billing';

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

    // Until when the agency runs: a paid plan, or the free first year, which starts once per account
    const { expiresAt: subscriptionExpiresAt, source: yearSource } = await agencyYearFor(String(user._id));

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

    // Add owner to agents array
    user.agencyId = agency._id as unknown as mongoose.Types.ObjectId;
    agency.totalAgents = 1;
    await agency.save();

    // Update user with agency reference
    user.agencyId = agency._id as unknown as mongoose.Types.ObjectId;
    user.isEnterpriseTier = true;
    user.isSubscribed = true;
    user.agencyName = agency.name;
    user.subscriptionPlan = 'agency_yearly';
    user.subscriptionStatus = 'active';

    user.subscriptionExpiresAt = subscriptionExpiresAt;

    // Get enterprise product limits from DB (configurable in admin)
    const agencyProduct = await Product.findOne({ productId: 'agency_yearly' }).lean();
    const enterpriseListingsLimit = agencyProduct?.listingsLimit ?? ENTERPRISE_TIER_LIMITS.LISTINGS;
    const enterprisePromoCoupons = agencyProduct?.promotionCoupons ?? ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS;

    // Set the owner's subscription to agency_owner tier with enterprise limits
    if (!user.subscription) {
      user.subscription = {
        tier: 'free',
        status: 'active',
        listingsLimit: 3,
        activeListingsCount: 0,
        privateSellerCount: 0,
        agentCount: 0,
        totalPaid: 0,
      } as any;
    }
    user.subscription.tier = 'agency_owner';
    user.subscription.status = 'active';
    user.subscription.listingsLimit = enterpriseListingsLimit;
    user.subscription.expiresAt = subscriptionExpiresAt;
    user.subscription.promotionCoupons = {
      monthly: enterprisePromoCoupons,
      available: enterprisePromoCoupons,
      used: 0,
      rollover: 0,
      lastRefresh: new Date(),
    };
    user.subscription.savedSearchesLimit = -1; // Unlimited

    // Set agency.role to 'owner' for proper detection in getMe
    user.agency = {
      agencyId: agency._id as any,
      role: 'owner',
    };

    // If user is not already an agent, change their role to agent
    if (user.role !== 'agent') {
      user.role = 'agent';
    }

    await user.save();

    // Create Subscription document for the owner (source of truth for frontend)
    try {
      const existingSubscription = await Subscription.findOne({ userId: user._id });
      if (yearSource === 'paid') {
        agencyLogger.info(`Agency owner ${user._id} keeps the plan they pay for`);
      } else if (existingSubscription) {
        existingSubscription.productId = 'agency_yearly';
        existingSubscription.store = 'agency_creation';
        existingSubscription.purchaseToken = `agency_owner_${user._id}`;
        existingSubscription.transactionId = `agency_owner_${user._id}`;
        existingSubscription.status = 'active';
        existingSubscription.startDate = new Date();
        existingSubscription.renewalDate = subscriptionExpiresAt;
        existingSubscription.expirationDate = subscriptionExpiresAt;
        existingSubscription.autoRenewing = true;
        existingSubscription.price = 0;
        existingSubscription.currency = 'EUR';
        existingSubscription.isAcknowledged = true;
        existingSubscription.expiryReminderSent = false;
        await existingSubscription.save();
      } else {
        await Subscription.create({
          userId: user._id,
          productId: 'agency_yearly',
          store: 'agency_creation',
          purchaseToken: `agency_owner_${user._id}`,
          transactionId: `agency_owner_${user._id}`,
          status: 'active',
          startDate: new Date(),
          renewalDate: subscriptionExpiresAt,
          expirationDate: subscriptionExpiresAt,
          autoRenewing: true,
          price: 0,
          currency: 'EUR',
          isAcknowledged: true,
        });
      }
      agencyLogger.info(`✅ Created Enterprise Subscription document for agency owner ${user._id}`);
    } catch (subError: any) {
      if (subError.code === 11000) {
        agencyLogger.warn(`Duplicate subscription key for agency owner ${user._id}, skipping`);
      } else {
        agencyLogger.error(`Error creating owner subscription: ${subError.message}`);
      }
    }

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

    // Generate 5 agent registration coupons for Enterprise subscribers
    let agentCouponsGenerated = false;
    let agentCouponsEmailSent = false;
    let generatedCoupons: Array<{ code: string; expiresAt: Date }> = [];

    // Check if user has Enterprise subscription
    const isEnterprise = user.subscriptionPlan?.includes('enterprise') ||
                         user.subscriptionPlan === 'agency_yearly' ||
                         user.isEnterpriseTier;

    if (isEnterprise) {
      try {
        // Generate agent coupons directly
        const couponExpiresAt = subscriptionExpiresAt; // What a coupon gives ends with the agency's own year

        for (let i = 0; i < 5; i++) {
          const code = agency.generateCouponCode();
          agency.agentCoupons.push({
            code,
            generatedAt: new Date(),
            expiresAt: couponExpiresAt,
            status: 'available',
          } as any);
          generatedCoupons.push({ code, expiresAt: couponExpiresAt });
        }

        // Update agency subscription status
        agency.subscription = {
          status: 'active' as const,
          startDate: new Date(),
          expiresAt: subscriptionExpiresAt,
          amount: 1000,
          currency: 'EUR',
          autoRenew: true,
        };

        // Initialize promotion coupons immediately so agency doesn't wait for monthly cron
        const [agencyProduct, agentProduct] = await Promise.all([
          Product.findOne({ productId: 'agency_yearly' }).lean(),
          Product.findOne({ productId: 'agency_agent_yearly' }).lean(),
        ]);
        const monthlyPromotionAmount = agencyProduct?.promotionCoupons || ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS;
        agency.promotionCoupons = {
          monthly: monthlyPromotionAmount,
          available: monthlyPromotionAmount,
          used: 0,
          lastRefresh: new Date(),
        };

        await agency.save();
        agentCouponsGenerated = true;
        agencyLogger.info(`🎟️ Generated 5 agent registration coupons and ${monthlyPromotionAmount} promotion coupons for new agency ${agency.name}`);

        // Send emails with coupon codes and welcome message
        try {
          const { sendAgentRegistrationCouponsEmail, sendEnterpriseWelcomeEmail } = await import('../../notifications');

          // Use the already-fetched Enterprise product for coupon breakdown values
          const enterpriseProduct = agencyProduct;
          const promotionCoupons = {
            total: enterpriseProduct?.promotionCoupons || ENTERPRISE_TIER_LIMITS.PROMOTION_COUPONS,
            premium: enterpriseProduct?.premiumCoupons || ENTERPRISE_TIER_LIMITS.PREMIUM_COUPONS,
            highlighted: enterpriseProduct?.highlightedCoupons || ENTERPRISE_TIER_LIMITS.HIGHLIGHTED_COUPONS,
            featured: enterpriseProduct?.featuredCoupons || ENTERPRISE_TIER_LIMITS.FEATURED_COUPONS,
          };

          // Send agent registration coupons email with dynamic limit from DB
          await sendAgentRegistrationCouponsEmail({
            email: user.email,
            ownerName: user.name || 'Agency Owner',
            agencyName: agency.name,
            coupons: generatedCoupons,
            agentListingsLimit: agentProduct?.listingsLimit ?? 30,
          });

          // Send welcome/thank you email with promotion coupon breakdown
          await sendEnterpriseWelcomeEmail({
            email: user.email,
            ownerName: user.name || 'Agency Owner',
            agencyName: agency.name,
            promotionCoupons,
            agentCoupons: enterpriseProduct?.agentCoupons || 5,
            teamMembersLimit: enterpriseProduct?.teamMembersLimit || ENTERPRISE_TIER_LIMITS.TEAM_MEMBERS,
            listingsLimit: enterpriseProduct?.listingsLimit || ENTERPRISE_TIER_LIMITS.LISTINGS,
          });

          // Promotion coupon codes are generated and emailed by subscriptionPaymentService
          // when the Enterprise payment is processed (monthly coupons email).

          agentCouponsEmailSent = true;
          agencyLogger.info(`📧 Enterprise welcome emails sent to ${user.email}`);
        } catch (emailError) {
          agencyLogger.error('⚠️ Failed to send Enterprise emails:', emailError);
        }
      } catch (couponError) {
        agencyLogger.error('⚠️ Error generating agent coupons:', couponError);
        // Don't fail agency creation if coupon generation fails
      }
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
      agentCoupons: agentCouponsGenerated
        ? {
            generated: true,
            count: generatedCoupons.length,
            codes: generatedCoupons.map(c => ({ code: c.code, expiresAt: c.expiresAt })),
            emailSent: agentCouponsEmailSent,
            message: '🎟️ 5 agent registration codes generated! Check your email or the codes below.',
          }
        : undefined,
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
