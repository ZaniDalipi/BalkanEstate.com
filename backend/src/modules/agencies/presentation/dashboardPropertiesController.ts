import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { IAgency } from '../infrastructure/models/Agency';
import { Property } from '../../properties/models';
import { IUser } from '../../users/models';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { archiveDeletedListings } from '../../properties';
import { parsePagination } from './agencyDashboardShared';

// @desc    Get agency properties with filtering and pagination
// @route   GET /api/agency-dashboard/:agencyId/properties
// @access  Private (Agency owner/admin)
export const getProperties = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const { page, limit, skip } = parsePagination(req.query);
    const { status, listingType, agentId, sortBy = 'createdAt', order = 'desc' } = req.query;

    const agentUserIds = agency.agents.map((id) => new mongoose.Types.ObjectId(String(id)));

    const filter: any = {
      sellerId: { $in: agentUserIds },
      createdAsRole: 'agent', // Only show listings posted as agent in the agency dashboard
    };

    if (status && typeof status === 'string') {
      filter.status = status;
    }

    if (listingType && typeof listingType === 'string') {
      filter.listingType = listingType;
    }

    if (agentId && typeof agentId === 'string') {
      // Verify the filtered agent belongs to this agency
      const isAgencyAgent = agency.agents.some(
        (id) => String(id) === agentId
      );
      if (isAgencyAgent) {
        filter.sellerId = new mongoose.Types.ObjectId(agentId);
      }
    }

    const sortOrder = order === 'asc' ? 1 : -1;
    const sortField = typeof sortBy === 'string' ? sortBy : 'createdAt';

    const [properties, total] = await Promise.all([
      Property.find(filter)
        .select(
          'title status listingType price city country beds baths sqft imageUrl views saves inquiries isPromoted promotionTier sellerId createdByName createdAt updatedAt'
        )
        .sort({ [sortField]: sortOrder })
        .skip(skip)
        .limit(limit)
        .lean(),
      Property.countDocuments(filter),
    ]);

    res.status(200).json({
      properties,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    agencyLogger.error('Get properties error:', error);
    res.status(500).json({ message: 'Error fetching properties' });
  }
};

// @desc    Perform bulk actions on agency properties (activate, deactivate, etc.)
// @route   POST /api/agency-dashboard/:agencyId/properties/bulk-action
// @access  Private (Agency owner/admin)
export const bulkPropertyAction = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;

    // Whitelist allowed body fields
    const { propertyIds, action } = req.body;

    if (!Array.isArray(propertyIds) || propertyIds.length === 0) {
      res.status(400).json({ message: 'propertyIds must be a non-empty array' });
      return;
    }

    const allowedActions = ['activate', 'deactivate', 'draft', 'delete'];
    if (!action || !allowedActions.includes(action)) {
      res.status(400).json({
        message: `Invalid action. Allowed actions: ${allowedActions.join(', ')}`,
      });
      return;
    }

    // Cap at 50 properties per bulk action
    if (propertyIds.length > 50) {
      res.status(400).json({ message: 'Maximum 50 properties per bulk action' });
      return;
    }

    const agentUserIds = agency.agents.map((id) => String(id));

    // Validate all property IDs are valid ObjectIds
    const validPropertyIds = propertyIds.filter(
      (id: string) =>
        mongoose.Types.ObjectId.isValid(id) && /^[a-fA-F0-9]{24}$/.test(id)
    );

    if (validPropertyIds.length === 0) {
      res.status(400).json({ message: 'No valid property IDs provided' });
      return;
    }

    // Ensure all targeted properties belong to agency agents
    const targetFilter = {
      _id: { $in: validPropertyIds.map((id: string) => new mongoose.Types.ObjectId(id)) },
      sellerId: { $in: agentUserIds.map((id) => new mongoose.Types.ObjectId(id)) },
    };

    let affected = 0;

    switch (action) {
      case 'activate': {
        const result = await Property.updateMany(targetFilter, {
          $set: { status: 'active' },
        });
        affected = result.modifiedCount;
        break;
      }
      case 'deactivate': {
        const result = await Property.updateMany(targetFilter, {
          $set: { status: 'draft' },
        });
        affected = result.modifiedCount;
        break;
      }
      case 'draft': {
        const result = await Property.updateMany(targetFilter, {
          $set: { status: 'draft' },
        });
        affected = result.modifiedCount;
        break;
      }
      case 'delete': {
        const actingUser = req.user as IUser | undefined;
        await archiveDeletedListings(await Property.find(targetFilter), {
          kind: 'agency',
          userId: actingUser ? String(actingUser._id) : undefined,
          name: actingUser?.name ?? agency.name,
          email: actingUser?.email,
        });
        const result = await Property.deleteMany(targetFilter);
        affected = result.deletedCount;
        break;
      }
      default:
        res.status(400).json({ message: 'Invalid action' });
        return;
    }

    agencyLogger.info(
      `Bulk action '${action}' performed on ${affected} properties for agency ${agency._id}`
    );

    res.status(200).json({
      message: `Bulk action '${action}' completed successfully`,
      affected,
    });
  } catch (error: any) {
    agencyLogger.error('Bulk property action error:', error);
    res.status(500).json({ message: 'Error performing bulk property action' });
  }
};
