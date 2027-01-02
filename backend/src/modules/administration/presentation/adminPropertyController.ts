import { Request, Response } from 'express';
import { Property } from '../../properties/models';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { emitPropertyUpdated, archiveDeletedListing } from '../../properties';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import { adminActor } from './adminShared';
import { pagingOf } from '../../../shared/utils/paging';

// @desc    Get all properties with filters
// @route   GET /api/admin/properties
// @access  Private/Admin + VPN
export const getAllPropertiesAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, search, isPromoted, propertyType } = req.query;

    const query: any = {};
    if (status) query.status = status;
    if (propertyType) query.propertyType = propertyType;
    if (isPromoted === 'true') query.isPromoted = true;
    else if (isPromoted === 'false') query.isPromoted = false;
    if (search) {
      const safeSearch = escapeRegex(String(search));
      query.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { address: { $regex: safeSearch, $options: 'i' } },
        { city: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const { page: pageNum, limit: limitNum, skip } = pagingOf(req.query, 50);

    const properties = await Property.find(query)
      .populate('sellerId', 'name email role avatarUrl avatarOptions gender')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await Property.countDocuments(query);

    res.json({
      properties,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
      },
    });
  } catch (error: any) {
    adminLogger.error('Get properties error:', error);
    res.status(500).json({ message: 'Error fetching properties' });
  }
};

// @desc    Update property details
// @route   PATCH /api/admin/properties/:id
// @access  Private/Admin
export const updateProperty = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const updates = req.body;

    // Prevent updating certain fields through this endpoint
    delete updates.sellerId;
    delete updates.createdByName;
    delete updates.createdByEmail;
    // Price can only be changed by the property owner, not admin
    delete updates.price;
    delete updates.priceType;

    // When toggling promotion, set/clear the 7-day window automatically
    if ('isPromoted' in updates) {
      if (updates.isPromoted === true) {
        const now = new Date();
        updates.promotionStartDate = now;
        updates.promotionEndDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
        if (!updates.promotionTier) {
          updates.promotionTier = 'standard';
        }
      } else {
        updates.promotionStartDate = null;
        updates.promotionEndDate = null;
        updates.promotionTier = null;
        updates.hasUrgentBadge = false;
      }
    }

    const property = await Property.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
      context: 'query'
    })
      .populate('sellerId', 'name email role avatarUrl avatarOptions gender');

    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    invalidateCache('/api/properties');

    res.json({
      message: 'Property updated successfully',
      property,
    });
  } catch (error: any) {
    adminLogger.error('Update property error:', error);

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map((err: any) => err.message);
      res.status(400).json({ message: 'Validation error', errors });
      return;
    }

    res.status(500).json({ message: 'Error updating property' });
  }
};

// @desc    Delete property
// @route   DELETE /api/admin/properties/:id
// @access  Private/Admin + VPN
export const deleteProperty = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const property = await Property.findById(id);
    if (!property) {
      res.status(404).json({ message: 'Property not found' });
      return;
    }

    await archiveDeletedListing(property, adminActor(req));
    await property.deleteOne();
    invalidateCache('/api/properties');

    res.json({ message: 'Property deleted successfully' });
  } catch (error: any) {
    adminLogger.error('Delete property error:', error);
    res.status(500).json({ message: 'Error deleting property' });
  }
};

// before they appear on the public Luxury Villas tab.
// @desc    List luxury villas by approval status (default: pending)
// @route   GET /api/admin/villa-approvals?status=pending
// @access  Private/Admin
export const getVillaApprovals = async (req: Request, res: Response): Promise<void> => {
  try {
    const status = (req.query.status as string) || 'pending';
    const allowed = ['pending', 'approved', 'rejected'];
    const filter: Record<string, unknown> = { propertyType: 'luxury-villa' };
    if (allowed.includes(status)) filter.villaApprovalStatus = status;

    const PAGE_SIZE = 200;
    // `count` is the true number of matching villas, not the page length —
    // otherwise it silently disagrees with the sidebar badge (which uses its
    // own countDocuments) once the queue exceeds a page.
    const [villas, count] = await Promise.all([
      Property.find(filter)
        .populate('sellerId', 'name email phone role')
        .sort({ createdAt: -1 })
        .limit(PAGE_SIZE)
        .lean(),
      Property.countDocuments(filter),
    ]);

    res.json({ count, status, villas, hasMore: count > villas.length });
  } catch (error: any) {
    adminLogger.error('Get villa approvals error:', error);
    res.status(500).json({ message: 'Error fetching villa approvals' });
  }
};

// @desc    Approve a luxury villa listing (publishes it to the villas tab)
// @route   POST /api/admin/villa-approvals/:id/approve
// @access  Private/Admin
export const approveVilla = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const villa = await Property.findById(id);
    if (!villa) {
      res.status(404).json({ message: 'Villa not found' });
      return;
    }
    if (villa.propertyType !== 'luxury-villa') {
      res.status(400).json({ message: 'Property is not a luxury villa' });
      return;
    }

    villa.villaApprovalStatus = 'approved';
    villa.villaApprovalReviewedBy = String((req.user as any)?._id || '');
    villa.villaApprovalReviewedAt = new Date();
    villa.villaApprovalReason = undefined;
    await villa.save();

    // GET /api/properties is cached and the public villa filter keys off
    // villaApprovalStatus, so without this the approval is invisible until the
    // cache expires. The change stream can't be relied on (it bails out on
    // standalone deploys), hence the explicit emit as well.
    invalidateCache('/api/properties');
    emitPropertyUpdated(String(villa._id), villa.toObject());

    adminLogger.info(`Luxury villa ${id} approved`);
    res.json({ message: 'Villa approved', id: String(villa._id), villaApprovalStatus: 'approved' });
  } catch (error: any) {
    adminLogger.error('Approve villa error:', error);
    res.status(500).json({ message: 'Error approving villa' });
  }
};

// @desc    Reject a luxury villa listing (keeps it hidden from the villas tab)
// @route   POST /api/admin/villa-approvals/:id/reject
// @access  Private/Admin
export const rejectVilla = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const { reason } = req.body;

    const villa = await Property.findById(id);
    if (!villa) {
      res.status(404).json({ message: 'Villa not found' });
      return;
    }
    if (villa.propertyType !== 'luxury-villa') {
      res.status(400).json({ message: 'Property is not a luxury villa' });
      return;
    }

    villa.villaApprovalStatus = 'rejected';
    villa.villaApprovalReviewedBy = String((req.user as any)?._id || '');
    villa.villaApprovalReviewedAt = new Date();
    // Always overwrite: leaving the previous reason in place when this rejection
    // gave none would attribute an old explanation to a new decision.
    villa.villaApprovalReason = reason ? String(reason).slice(0, 1000) : undefined;
    await villa.save();

    invalidateCache('/api/properties');
    emitPropertyUpdated(String(villa._id), villa.toObject());

    adminLogger.info(`Luxury villa ${id} rejected (reason: ${reason || 'none'})`);
    res.json({ message: 'Villa rejected', id: String(villa._id), villaApprovalStatus: 'rejected', reason: reason || undefined });
  } catch (error: any) {
    adminLogger.error('Reject villa error:', error);
    res.status(500).json({ message: 'Error rejecting villa' });
  }
};
