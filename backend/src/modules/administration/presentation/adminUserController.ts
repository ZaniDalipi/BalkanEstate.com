import { Request, Response } from 'express';
import { deleteListingMedia, deleteUserPersonalMedia } from '../../media';
import { User } from '../../users/models';
import { Agent } from '../../agencies/models';
import { Property } from '../../properties/models';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { archiveDeletedListings, archiveThumbnailPublicId } from '../../properties';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import type { IUser } from '../../users/models';
import { changeUserRole, claimFirstSuperAdmin, superAdminStatus, decideAccountDeletion } from '../../users';
import { adminActor } from './adminShared';
import { disconnectUser } from '../../../infrastructure/realtime/rooms';

// @desc    Get all users with filters
// @route   GET /api/admin/users
// @access  Private/Admin + VPN
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, isSubscribed, licenseVerified, search, page = 1, limit = 50, sortBy = 'createdAt', order = 'desc' } = req.query;

    const query: any = {};
    if (role) query.role = role;
    if (isSubscribed !== undefined) query.isSubscribed = isSubscribed === 'true';
    if (licenseVerified !== undefined) query.licenseVerified = licenseVerified === 'true';
    if (search) {
      const safeSearch = escapeRegex(String(search));
      query.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    // SECURITY: Whitelist sortBy to prevent sorting by internal/sensitive fields
    const ALLOWED_SORT_FIELDS = ['createdAt', 'updatedAt', 'name', 'email', 'role', 'isSubscribed', 'phone', 'city', 'country'];
    const safeSortBy = ALLOWED_SORT_FIELDS.includes(String(sortBy)) ? String(sortBy) : 'createdAt';
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;
    const sortOrder = order === 'asc' ? 1 : -1;

    const users = await User.find(query)
      .select('-password -refreshTokens -resetPasswordToken -resetPasswordExpires -emailVerificationToken -emailVerificationExpires -loginHistory -publicKey -__v')
      .sort({ [safeSortBy]: sortOrder })
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        currentPage: Number(page),
        totalPages: Math.ceil(total / Number(limit)),
        totalItems: total,
        itemsPerPage: Number(limit),
      },
    });
  } catch (error: any) {
    adminLogger.error('Get all users error:', error);
    res.status(500).json({ message: 'Error fetching users' });
  }
};

// @desc    Update user details or role
// @route   PATCH /api/admin/users/:id
// @access  Private/Admin + VPN
export const updateUserAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    // SECURITY: Whitelist allowed fields to prevent mass assignment.
    // Fields like password, refreshTokens, loginHistory, etc. can never be set here.
    // Sensitive fields like email, subscription, and enterprise tier are managed
    // through dedicated endpoints (subscription management, user self-service).
    const ALLOWED_ADMIN_UPDATE_FIELDS = [
      'name', 'phone', 'city', 'country',
      'status', 'isEmailVerified', 'licenseVerified',
      'licenseNumber', 'bio', 'languages', 'specializations',
      'serviceAreas', 'avatarOptions',
      'agencyName',
    ];

    const updates: Record<string, any> = {};
    for (const field of ALLOWED_ADMIN_UPDATE_FIELDS) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    // A role sent with the form goes through the same rules as the role
    // endpoint (only super admins grant admin roles, never your own role).
    let roleChanged = false;
    if (req.body.role !== undefined) {
      const current = await User.findById(id).select('role').lean<{ role: string }>();
      if (!current) {
        res.status(404).json({ message: 'User not found' });
        return;
      }
      if (req.body.role !== current.role) {
        const result = await changeUserRole(req.user as IUser, id, req.body.role);
        if (result.ok === false) {
          res.status(result.status).json({ message: result.message, error: result.code });
          return;
        }
        roleChanged = true;
      }
    }

    if (Object.keys(updates).length === 0) {
      if (roleChanged) {
        res.json({ message: 'User updated successfully', user: await User.findById(id).select('-password') });
        return;
      }
      res.status(400).json({ message: 'No valid fields to update' });
      return;
    }

    const user = await User.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
      context: 'query'
    }).select('-password');

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Invalidate related caches so changes reflect immediately across the app
    invalidateCache('/api/agents');
    invalidateCache('/api/agencies');
    invalidateCache('/api/properties');

    res.json({
      message: 'User updated successfully',
      user,
    });
  } catch (error: any) {
    adminLogger.error('Update user error:', error);

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err: any) => err.message);
      res.status(400).json({ message: 'Validation error', errors });
      return;
    }

    res.status(500).json({ message: 'Error updating user' });
  }
};

// @desc    Change a user's role (admin and super admin: super admins only)
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
export const updateUserRoleAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const result = await changeUserRole(req.user as IUser, id, req.body?.role);
    if (result.ok === false) {
      res.status(result.status).json({ message: result.message, error: result.code });
      return;
    }

    invalidateCache('/api/agents');
    invalidateCache('/api/agencies');
    res.json({ message: 'Role updated', user: result.user, previousRole: result.previousRole });
  } catch (error) {
    adminLogger.error('Update user role error:', error);
    res.status(500).json({ message: 'Error updating role' });
  }
};

// @desc    Whether the site has a super admin, and whether I may claim the first one
// @route   GET /api/admin/super-admin/status
// @access  Private/Admin
export const getSuperAdminStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    res.json(await superAdminStatus(req.user as IUser));
  } catch (error) {
    adminLogger.error('Super admin status error:', error);
    res.status(500).json({ message: 'Error checking super admin status' });
  }
};

// @desc    Become the site's first super admin (only while there is none)
// @route   POST /api/admin/super-admin/claim
// @access  Private/Admin
export const claimSuperAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await claimFirstSuperAdmin(req.user as IUser);
    if (result.ok === false) {
      res.status(result.status).json({ message: result.message, error: result.code });
      return;
    }
    res.json({ message: 'You are now super admin', user: result.user });
  } catch (error) {
    adminLogger.error('Claim super admin error:', error);
    res.status(500).json({ message: 'Error claiming super admin' });
  }
};

// @desc    Delete user
// @route   DELETE /api/admin/users/:id
// @access  Private/Admin + VPN
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const actor = req.user as IUser;
    const allowed = decideAccountDeletion({
      actorId: String(actor._id),
      actorRole: actor.role,
      targetId: String(user._id),
      targetRole: user.role,
      superAdminCount: user.role === 'super_admin' ? await User.countDocuments({ role: 'super_admin' }) : 0,
    });
    if (allowed.ok === false) {
      res.status(allowed.status).json({ message: allowed.message, error: allowed.code });
      return;
    }

    // Delete associated data
    if (user.role === 'agent') {
      await Agent.deleteMany({ userId: id });
    }

    // Keep a copy of each listing (and its one thumbnail) in the archive.
    const listings = await Property.find({ sellerId: id });
    await archiveDeletedListings(listings, adminActor(req));
    await Property.deleteMany({ sellerId: id });
    await user.deleteOne();
    disconnectUser(id);

    // The user and their listings are gone: remove the listings' media and the
    // user's personal files. Best-effort — logged, never blocks the delete.
    try {
      for (const listing of listings) {
        const thumbnail = archiveThumbnailPublicId(listing);
        await deleteListingMedia(id, String(listing._id), { keepPublicIds: thumbnail ? [thumbnail] : [] });
      }
      await deleteUserPersonalMedia(id);
    } catch (mediaError) {
      adminLogger.error('⚠️ Failed to delete media for removed user:', mediaError);
    }

    // Invalidate related caches so deletion reflects immediately across the app
    invalidateCache('/api/agents');
    invalidateCache('/api/agencies');
    invalidateCache('/api/properties');

    res.json({ message: 'User and associated data deleted successfully' });
  } catch (error: any) {
    adminLogger.error('Delete user error:', error);
    res.status(500).json({ message: 'Error deleting user' });
  }
};
