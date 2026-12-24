import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { User } from '../../users/models';
import { Agent, Agency } from '../../agencies/models';
import { validatePassword, passwordContainsUserInfo } from '../domain/passwordValidator';
import { sendVerificationEmail } from '../application/emailVerificationService';
import { generateTokenPair } from '../application/refreshTokenService';
import { activityLogger } from '../../../infrastructure/audit/activityLogger';
import { notifyAdmins } from '../../notifications';
import { authLogger } from '../../../infrastructure/logging/logger';
import { generateSecureAgentId } from '../../../shared/utils/secureRandom';
import { setRefreshTokenCookie } from './cookieUtils';
import { FREE_TIER_LIMITS } from '../../billing';
import { buildSafeUserResponse } from './userResponse';

// @desc    Register new user
// @route   POST /api/auth/signup
// @access  Public
export const signup = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, confirmPassword, name, phone, role, licenseNumber, agencyInvitationCode, languages } = req.body;

    // ============================================
    // STEP 0: Enforce allowed registration roles
    // CRITICAL: Never allow self-registration as admin/super_admin
    // ============================================
    const ALLOWED_SIGNUP_ROLES = ['buyer', 'private_seller', 'agent'];
    const sanitizedRole = ALLOWED_SIGNUP_ROLES.includes(role) ? role : 'buyer';

    // ============================================
    // STEP 1: Validate ALL inputs BEFORE any database writes
    // ============================================

    // Validate required fields
    if (!email || !password || !name) {
      res.status(400).json({
        message: 'Email, password, and name are required',
        code: 'MISSING_REQUIRED_FIELDS'
      });
      return;
    }

    // Validate phone number (required for all signups)
    if (!phone || typeof phone !== 'string' || phone.trim() === '') {
      res.status(400).json({
        message: 'Phone number is required',
        code: 'PHONE_REQUIRED'
      });
      return;
    }

    // Phone must start with + and a valid country code, followed by 6-12 digits
    const phoneRegex = /^\+\d{1,4}\d{6,12}$/;
    const cleanPhone = phone.replace(/[\s\-()]/g, '');
    if (!phoneRegex.test(cleanPhone)) {
      res.status(400).json({
        message: 'Invalid phone number format. Must include country code (e.g., +383 44 123 456)',
        code: 'INVALID_PHONE_FORMAT'
      });
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({
        message: 'Invalid email format',
        code: 'INVALID_EMAIL_FORMAT'
      });
      return;
    }

    // Validate password confirmation if provided
    if (confirmPassword && password !== confirmPassword) {
      res.status(400).json({
        message: 'Passwords do not match',
        code: 'PASSWORD_MISMATCH'
      });
      return;
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      res.status(400).json({
        message: 'Password does not meet security requirements',
        code: 'WEAK_PASSWORD',
        errors: passwordValidation.errors,
      });
      return;
    }

    // Check if password contains user info (email, name)
    const userInfo = [email.split('@')[0], name];
    if (passwordContainsUserInfo(password, userInfo)) {
      res.status(400).json({
        message: 'Password should not contain your email or name',
        code: 'PASSWORD_CONTAINS_USER_INFO'
      });
      return;
    }

    // Check if user already exists (case-insensitive)
    // Return a generic message to prevent email enumeration attacks.
    // An attacker should not be able to discover which emails are registered.
    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      res.status(400).json({
        message: 'Unable to create account. Please check your information and try again.',
        code: 'SIGNUP_FAILED'
      });
      return;
    }

    // ============================================
    // STEP 2: Validate agent-specific fields BEFORE creating user
    // ============================================

    let agencyName: string | undefined = undefined;
    let agencyId: mongoose.Types.ObjectId | undefined = undefined;
    let generatedAgentId: string | undefined = undefined;
    let verifiedAgency: any = null;

    if (sanitizedRole === 'agent') {
      // License number is optional — agents can register without one
      // and provide it later from their profile
      if (licenseNumber) {
        // Validate license number format
        const licenseRegex = /^[A-Z0-9-]+$/i;
        if (!licenseRegex.test(licenseNumber)) {
          res.status(400).json({
            message: 'Invalid license number format. Only letters, numbers, and hyphens are allowed.',
            code: 'INVALID_LICENSE_FORMAT'
          });
          return;
        }

        // Validate license number length
        if (licenseNumber.length < 5 || licenseNumber.length > 30) {
          res.status(400).json({
            message: 'License number must be between 5 and 30 characters',
            code: 'INVALID_LICENSE_LENGTH'
          });
          return;
        }

        // Check if license number already exists in User or Agent collection
        // Use a generic error message to prevent license enumeration
        const existingUserWithLicense = await User.findOne({ licenseNumber: licenseNumber });
        const existingAgentWithLicense = await Agent.findOne({ licenseNumber: licenseNumber });
        if (existingUserWithLicense || existingAgentWithLicense) {
          res.status(400).json({
            message: 'Unable to create account. Please check your information and try again.',
            code: 'SIGNUP_FAILED'
          });
          return;
        }
      }

      agencyName = 'Independent Agent'; // Default for independent agents

      // If agency invitation code is provided, verify it
      if (agencyInvitationCode) {
        verifiedAgency = await Agency.findOne({ invitationCode: agencyInvitationCode.toUpperCase() });

        if (!verifiedAgency) {
          res.status(400).json({
            message: 'Invalid agency invitation code. Please check the code and try again.',
            code: 'INVALID_AGENCY_CODE'
          });
          return;
        }

        agencyName = verifiedAgency.name;
        agencyId = verifiedAgency._id as unknown as mongoose.Types.ObjectId;
      }

      // Generate agent ID using secure random
      generatedAgentId = generateSecureAgentId();
    }

    // ============================================
    // STEP 3: All validations passed - NOW create records
    // ============================================

    // Determine listing limit based on role
    let activeListingsLimit = FREE_TIER_LIMITS.LISTINGS; // Default for buyers and private sellers
    if (sanitizedRole === 'agent') {
      activeListingsLimit = 0; // Agents need Pro subscription to post
    }

    // Create user with initialized stats
    const user = await User.create({
      email: email.toLowerCase(),
      password,
      name,
      phone: cleanPhone,
      role: sanitizedRole,
      licenseNumber: sanitizedRole === 'agent' && licenseNumber ? licenseNumber : undefined,
      agencyName: agencyName,
      agencyId: agencyId,
      agentId: generatedAgentId,
      isEmailVerified: false,
      activeListingsLimit,
      stats: {
        totalViews: 0,
        totalSaves: 0,
        totalInquiries: 0,
        propertiesSold: 0,
        totalSalesValue: 0,
        lastUpdated: new Date()
      }
    });

    // If agent, create Agent record and add to agency
    if (sanitizedRole === 'agent') {
      try {
        const agentLanguages = languages && languages.length > 0 ? languages : ['English'];
        const hasLicense = !!licenseNumber;

        await Agent.create({
          userId: user._id,
          agencyName: agencyName!,
          agencyId: agencyId || undefined,
          agentId: generatedAgentId!,
          ...(hasLicense ? { licenseNumber } : {}),
          licenseVerified: hasLicense,
          licenseVerificationDate: hasLicense ? new Date() : undefined,
          licenseStatus: hasLicense ? 'pending' : 'none',
          languages: agentLanguages,
          isActive: true,
        });

        // Add agent to agency's agents array if agency was provided
        if (agencyId && verifiedAgency) {
          const userObjectId = user._id as unknown as mongoose.Types.ObjectId;
          if (!verifiedAgency.agents.some((aid: any) => aid.toString() === userObjectId.toString())) {
            verifiedAgency.agents.push(userObjectId);
            verifiedAgency.totalAgents = verifiedAgency.agents.length;

            const existingLanguages = verifiedAgency.languages || [];
            const mergedLanguages = [...new Set([...existingLanguages, ...agentLanguages])];
            verifiedAgency.languages = mergedLanguages;

            await verifiedAgency.save();
          }
        }

        // Initialize dual-role system for agents
        user.availableRoles = ['agent', 'private_seller'];
        user.activeRole = 'agent';
        user.primaryRole = 'agent';

        // Initialize subscription as free tier - agents need Pro subscription to post
        user.subscription = {
          tier: 'free',
          status: 'active',
          listingsLimit: 0, // Agents start with 0, need Pro to post
          activeListingsCount: 0,
          privateSellerCount: 0,
          agentCount: 0,
          promotionCoupons: {
            monthly: FREE_TIER_LIMITS.PROMOTION_COUPONS,
            available: FREE_TIER_LIMITS.PROMOTION_COUPONS,
            used: 0,
            rollover: 0,
            lastRefresh: new Date(),
          },
          savedSearchesLimit: FREE_TIER_LIMITS.SAVED_SEARCHES,
          totalPaid: 0,
        };

        user.subscriptionStatus = 'active';
        user.activeListingsLimit = 0;

        await user.save();

      } catch (agentError: any) {
        // If agent creation fails, delete the user to maintain consistency
        await User.findByIdAndDelete(user._id);
        res.status(500).json({
          message: 'Failed to create agent profile. Please try again.',
          code: 'AGENT_CREATION_FAILED'
        });
        return;
      }
    }

    // Send email verification (non-blocking)
    try {
      await sendVerificationEmail(user);
    } catch (emailError) {
      // Don't block signup if email fails
    }

    // Generate token pair
    const deviceInfo = {
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip || req.socket.remoteAddress,
    };
    const tokens = await generateTokenPair(user, deviceInfo);

    // Log successful signup
    activityLogger.logSignup(String(user._id), user.email, sanitizedRole, req);
    notifyAdmins({
      kind: 'user_registered',
      userId: String(user._id),
      name: user.name,
      email: user.email,
      role: sanitizedRole,
      provider: 'email',
    });

    // Set refresh token as httpOnly cookie (not accessible to JS)
    setRefreshTokenCookie(res, tokens.refreshToken);

    res.status(201).json({
      accessToken: tokens.accessToken,
      // refreshToken is set as httpOnly cookie only - never exposed in response body
      user: {
        ...buildSafeUserResponse(user),
        availableRoles: user.availableRoles,
        activeRole: user.activeRole,
        requiresSubscription: sanitizedRole === 'agent' && !user.isSubscribed,
      },
    });
  } catch (error: any) {
    authLogger.error('Signup error:', error);

    // Handle MongoDB duplicate key errors with generic messages
    // to prevent enumeration of existing emails/licenses
    if (error.code === 11000) {
      res.status(400).json({
        message: 'Unable to create account. Please check your information and try again.',
        code: 'SIGNUP_FAILED'
      });
      return;
    }

    res.status(500).json({
      message: 'An error occurred during signup. Please try again.',
      code: 'SIGNUP_ERROR'
    });
  }
};
