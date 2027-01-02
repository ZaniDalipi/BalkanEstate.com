import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { User, IUser } from '../../users/models';
import { Agent, Agency } from '../../agencies/models';
import { authLogger } from '../../../infrastructure/logging/logger';
import { generateSecureAgentId } from '../../../shared/utils/secureRandom';
import { validateLicenseNumber } from '../../agencies';
import { readRoleChange } from '../domain/accountFields';
import { memberAgencyOf } from '../../agencies';
import { answerAppError } from '../../../shared/http/coded';

// @desc    Switch user role (with license validation for agent)
// @route   POST /api/auth/switch-role
// @access  Private
export const switchRole = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { role } = req.body ?? {};
    const { licenseNumber, licenseCountry, agencyInvitationCode, languages, phone } = readRoleChange(req.body);

    // Validate role
    const validRoles = ['buyer', 'private_seller', 'agent'];
    if (!validRoles.includes(role)) {
      res.status(400).json({ message: 'Invalid role' });
      return;
    }

    const currentUser = req.user as IUser;

    // Prevent admin/super_admin from switching profiles
    const adminRoles = ['admin', 'super_admin'];
    if (adminRoles.includes(currentUser.role)) {
      res.status(403).json({ message: 'Admin users cannot switch profiles' });
      return;
    }

    const user = await User.findById(String(currentUser._id));

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Prevent agency members from switching profile to private_seller
    // They can still POST listings as private_seller, but their profile role stays as agent
    if (role === 'private_seller' && user.agencyId) {
      res.status(403).json({
        message: 'You are currently part of an agency. To switch your profile to Private Seller, you must leave your agency first. You can still post individual listings as a private seller without switching.',
        code: 'AGENCY_MEMBER_CANNOT_SWITCH',
        agencyId: String(user.agencyId),
        agencyName: user.agencyName,
      });
      return;
    }

    // Phone number is required for agent and private_seller roles.
    // Accept it from the request body OR check if the user already has one on file.
    if (role === 'agent' || role === 'private_seller') {
      const hasPhone = phone?.trim() || user.phone;
      if (!hasPhone) {
        res.status(400).json({
          message: 'Phone number is required to become an agent or seller',
          code: 'PHONE_REQUIRED',
        });
        return;
      }

      // If a new phone was provided, validate format and persist it
      if (phone?.trim()) {
        const cleaned = phone.trim().replace(/[\s\-\(\)\.]/g, '');
        const phoneRegex = /^\+?[0-9]{7,15}$/;
        if (!phoneRegex.test(cleaned)) {
          res.status(400).json({
            message: 'Invalid phone number format. Use 7-15 digits, optionally starting with +',
            code: 'INVALID_PHONE',
          });
          return;
        }
        user.phone = phone.trim();
      }
    }

    // If switching to agent role
    if (role === 'agent') {
      // Check if user was previously an agent (switching back from private_seller)
      const existingAgentRecord = await Agent.findOne({ userId: user._id });

      if (existingAgentRecord && !licenseNumber) {
        // Reactivate existing agent profile
        user.role = 'agent';
        user.agencyName = existingAgentRecord.agencyName;
        user.agentId = existingAgentRecord.agentId;
        user.licenseNumber = existingAgentRecord.licenseNumber;
        // Back into the agency only while the agency still counts them in
        const stillMemberOf = await memberAgencyOf(user._id);
        if (!stillMemberOf) {
          existingAgentRecord.agencyId = undefined;
          existingAgentRecord.agencyName = 'Independent Agent';
          user.agencyName = 'Independent Agent';
        }
        user.agencyId = stillMemberOf?._id as typeof user.agencyId;
        existingAgentRecord.isActive = true;
        await existingAgentRecord.save();
        await user.save();

        res.json({
          message: 'Switched back to agent role successfully',
          user: {
            id: String(user._id),
            email: user.email,
            name: user.name,
            phone: user.phone,
            role: user.role,
            avatarUrl: user.avatarUrl,
            city: user.city,
            country: user.country,
            agencyName: user.agencyName,
            agencyId: user.agencyId,
            agentId: user.agentId,
            licenseNumber: user.licenseNumber,
            licenseVerified: user.licenseVerified,
            listingsCount: user.listingsCount,
            totalListingsCreated: user.totalListingsCreated,
            isSubscribed: user.isSubscribed,
          },
        });
        return;
      }

      // License is optional — validate format if provided
      let licenseValid = false;
      if (licenseNumber) {
        if (!licenseCountry) {
          res.status(400).json({
            message: 'Country is required when providing a license number',
            code: 'LICENSE_COUNTRY_REQUIRED',
          });
          return;
        }

        const validation = validateLicenseNumber(licenseNumber, licenseCountry);
        if (!validation.valid) {
          res.status(400).json({
            message: 'Invalid license number format for the selected country',
            code: 'INVALID_LICENSE_FORMAT',
            formatHint: validation.formatHint,
          });
          return;
        }
        licenseValid = true;

        // Check if license number is already in use by another agent
        const existingAgent = await Agent.findOne({
          licenseNumber,
          userId: { $ne: user._id },
        });

        if (existingAgent) {
          res.status(400).json({
            message: 'This license number is already registered to another agent',
          });
          return;
        }
      }

      let agency = null;
      let agencyName = 'Independent Agent'; // Default for independent agents

      // If agency invitation code is provided, verify it
      if (agencyInvitationCode) {
        agency = await Agency.findOne({ invitationCode: agencyInvitationCode.toUpperCase() });

        if (!agency) {
          res.status(404).json({
            message: 'Invalid agency invitation code. Please check the code and try again.'
          });
          return;
        }

        agencyName = agency.name; // Use verified agency name
      }

      const generatedAgentId = generateSecureAgentId();

      // Start a MongoDB session for atomic operations
      const session = await mongoose.startSession();
      session.startTransaction();

      try {
        // Update agent-specific fields in User model
        user.licenseNumber = licenseNumber || undefined;
        user.agencyName = agencyName;
        user.agentId = generatedAgentId;
        // License is pending admin review if provided, otherwise unverified
        user.licenseVerified = false;
        user.licenseVerificationDate = undefined;

        // Link to agency if one was provided
        if (agency) {
          user.agencyId = agency._id as unknown as mongoose.Types.ObjectId;
        }

        // Update role
        user.role = role;
        await user.save({ session });

        // Create or update Agent record in separate table
        const existingAgentRecord = await Agent.findOne({ userId: user._id }).session(session);

        // Use provided languages or default to English
        const agentLanguages = languages && languages.length > 0 ? languages : ['English'];

        if (existingAgentRecord) {
          // Update existing agent record
          existingAgentRecord.agencyName = agencyName;
          existingAgentRecord.agencyId = agency ? (agency._id as mongoose.Types.ObjectId) : undefined;
          existingAgentRecord.agentId = generatedAgentId;
          existingAgentRecord.licenseNumber = licenseNumber || undefined;
          existingAgentRecord.licenseCountry = licenseCountry || undefined;
          existingAgentRecord.licenseVerified = false;
          existingAgentRecord.licenseVerificationDate = undefined;
          existingAgentRecord.licenseStatus = licenseValid ? 'pending' : 'none';
          existingAgentRecord.languages = agentLanguages;
          existingAgentRecord.isActive = true;
          await existingAgentRecord.save({ session });
        } else {
          // Create new agent record
          await Agent.create([{
            userId: user._id,
            agencyName: agencyName,
            agencyId: agency ? agency._id : undefined,
            agentId: generatedAgentId,
            licenseNumber: licenseNumber || undefined,
            licenseCountry: licenseCountry || undefined,
            licenseVerified: false,
            licenseStatus: licenseValid ? 'pending' : 'none',
            languages: agentLanguages,
            isActive: true,
          }], { session });
        }

        // Add agent to agency's agents array if agency was provided
        if (agency) {
          const userObjectId = user._id as unknown as mongoose.Types.ObjectId;
          if (!agency.agents.some(agentId => agentId.toString() === userObjectId.toString())) {
            agency.agents.push(userObjectId);
            agency.totalAgents = agency.agents.length;

            // Auto-sync agent languages to agency (merge unique languages)
            const existingLanguages = agency.languages || [];
            const mergedLanguages = [...new Set([...existingLanguages, ...agentLanguages])];
            agency.languages = mergedLanguages;

            // Add to agentDetails for tracking join order
            if (!agency.agentDetails) {
              agency.agentDetails = [];
            }
            agency.agentDetails.push({
              userId: userObjectId,
              joinedAt: new Date(),
              isActive: true,
            } as any);

            await agency.save({ session });
          }
        }

        // Commit the transaction
        await session.commitTransaction();
      } catch (txError) {
        // Abort transaction on error
        await session.abortTransaction();
        throw txError;
      } finally {
        session.endSession();
      }
    } else {
      // For non-agent role switches
      // If switching from agent to private_seller, deactivate agent profile but keep data
      if (user.role === 'agent' && role === 'private_seller') {
        const agentProfile = await Agent.findOne({ userId: user._id });
        if (agentProfile) {
          agentProfile.isActive = false;
          await agentProfile.save();
        }
      }

      // Update the role
      user.role = role;
      await user.save();
    }

    res.json({
      message: 'Role updated successfully',
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        avatarUrl: user.avatarUrl,
        city: user.city,
        country: user.country,
        agencyName: user.agencyName,
        agencyId: user.agencyId ? String(user.agencyId) : undefined,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        licenseVerified: user.licenseVerified,
        listingsCount: user.listingsCount,
        totalListingsCreated: user.totalListingsCreated,
        isSubscribed: user.isSubscribed,
      },
    });
  } catch (error: any) {
    authLogger.error('Switch role error:', error);
    res.status(500).json({ message: 'Error switching role' });
  }
};

// @desc    Set active role (switch context)
// @route   POST /api/auth/set-active-role
// @access  Private
export const setActiveRole = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { activeRole } = req.body;

    if (!activeRole) {
      res.status(400).json({ message: 'Active role is required' });
      return;
    }

    const user = await User.findById((req.user as IUser)._id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if user has access to this role
    if (!user.availableRoles || !user.availableRoles.includes(activeRole)) {
      res.status(403).json({
        message: 'You do not have access to this role',
        availableRoles: user.availableRoles
      });
      return;
    }

    // Prevent agency members from switching active role to private_seller
    if (activeRole === 'private_seller' && user.agencyId) {
      res.status(403).json({
        message: 'You are currently part of an agency. To switch your profile to Private Seller, you must leave your agency first. You can still post individual listings as a private seller without switching.',
        code: 'AGENCY_MEMBER_CANNOT_SWITCH',
        agencyId: String(user.agencyId),
        agencyName: user.agencyName,
      });
      return;
    }

    // Update active role
    user.activeRole = activeRole;
    await user.save();

    res.json({
      message: 'Active role updated successfully',
      activeRole: user.activeRole,
      availableRoles: user.availableRoles,
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        availableRoles: user.availableRoles,
        activeRole: user.activeRole,
        primaryRole: user.primaryRole,
        avatarUrl: user.avatarUrl,
        city: user.city,
        country: user.country,
        agencyName: user.agencyName,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        isSubscribed: user.isSubscribed,
      },
    });
  } catch (error: any) {
    authLogger.error('Set active role error:', error);
    res.status(500).json({ message: 'Error setting active role' });
  }
};

// @desc    Add role to user (e.g., become an agent)
// @route   POST /api/auth/add-role
// @access  Private
export const addRole = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const { newRole } = req.body ?? {};
    const { licenseNumber, licenseCountry } = readRoleChange(req.body);

    if (!newRole) {
      res.status(400).json({ message: 'New role is required' });
      return;
    }

    // Whitelist allowed roles to prevent privilege escalation
    const ALLOWED_ROLES = ['buyer', 'agent', 'private_seller'];
    if (!ALLOWED_ROLES.includes(newRole)) {
      res.status(400).json({ message: 'Invalid role specified' });
      return;
    }

    const user = await User.findById((req.user as IUser)._id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Check if user already has this role
    if (user.availableRoles && user.availableRoles.includes(newRole)) {
      res.status(400).json({ message: 'You already have this role' });
      return;
    }

    // Validate agent role requirements (license is optional)
    if (newRole === 'agent') {
      if (licenseNumber) {
        if (!licenseCountry) {
          res.status(400).json({
            message: 'Country is required when providing a license number',
            code: 'LICENSE_COUNTRY_REQUIRED',
          });
          return;
        }
        const validation = validateLicenseNumber(licenseNumber, licenseCountry);
        if (!validation.valid) {
          res.status(400).json({
            message: 'Invalid license number format for the selected country',
            code: 'INVALID_LICENSE_FORMAT',
            formatHint: validation.formatHint,
          });
          return;
        }
        user.licenseNumber = licenseNumber;
        user.licenseVerified = false; // Pending admin review
      }
      // An agency's name comes with its membership, never from the request
      if (!user.agencyId) user.agencyName = 'Independent Agent';
    }

    // Add role to availableRoles
    if (!user.availableRoles) {
      user.availableRoles = [user.role || 'buyer'];
    }
    user.availableRoles.push(newRole);

    // Set as active role
    user.activeRole = newRole;

    await user.save();

    res.json({
      message: `Successfully added ${newRole} role`,
      availableRoles: user.availableRoles,
      activeRole: user.activeRole,
      user: {
        id: String(user._id),
        email: user.email,
        name: user.name,
        phone: user.phone,
        role: user.role,
        availableRoles: user.availableRoles,
        activeRole: user.activeRole,
        primaryRole: user.primaryRole,
        avatarUrl: user.avatarUrl,
        city: user.city,
        country: user.country,
        agencyName: user.agencyName,
        agentId: user.agentId,
        licenseNumber: user.licenseNumber,
        isSubscribed: user.isSubscribed,
      },
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    authLogger.error('Add role error:', error);
    res.status(500).json({ message: 'Error adding role' });
  }
};
