import { Request, Response } from 'express';
import { Inquiry } from '../../messaging/models';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import { pagingOf } from '../../../shared/utils/paging';

const INQUIRY_SORTS = ['createdAt', 'updatedAt', 'status', 'type', 'buyerName', 'recipientName', 'propertyTitle'];

// @desc    Get all inquiries with filters
// @route   GET /api/admin/inquiries
// @access  Private/Admin
export const getAllInquiries = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      type,
      status,
      search,
      sortBy = 'createdAt',
      order = 'desc'
    } = req.query;

    const query: any = {};
    if (type && type !== 'all') query.type = type;
    if (status && status !== 'all') query.status = status;
    if (search) {
      const safeSearch = escapeRegex(String(search));
      query.$or = [
        { buyerName: { $regex: safeSearch, $options: 'i' } },
        { buyerEmail: { $regex: safeSearch, $options: 'i' } },
        { recipientName: { $regex: safeSearch, $options: 'i' } },
        { propertyTitle: { $regex: safeSearch, $options: 'i' } },
        { message: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const { page: pageNum, limit: limitNum, skip } = pagingOf(req.query, 50);
    const sortOrder = order === 'asc' ? 1 : -1;

    // High-priority inquiries (advertising requests) always sort to the top.
    // 'high' < 'normal' alphabetically, so ascending puts high-priority first.
    const inquiries = await Inquiry.find(query)
      .populate('recipientId', 'name email role avatarUrl avatarOptions gender')
      .populate('propertyId', 'title images price city country')
      .sort({ priority: 1, [INQUIRY_SORTS.includes(String(sortBy)) ? String(sortBy) : 'createdAt']: sortOrder })
      .skip(skip)
      .limit(limitNum)
      .lean();

    const total = await Inquiry.countDocuments(query);

    // Get status counts for filtering
    const statusCounts = await Inquiry.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const typeCounts = await Inquiry.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]);

    res.json({
      inquiries,
      pagination: {
        currentPage: pageNum,
        totalPages: Math.ceil(total / limitNum),
        totalItems: total,
        itemsPerPage: limitNum,
      },
      counts: {
        byStatus: statusCounts.reduce((acc: any, item: any) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        byType: typeCounts.reduce((acc: any, item: any) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
      },
    });
  } catch (error: any) {
    adminLogger.error('Get all inquiries error:', error);
    res.status(500).json({ message: 'Error fetching inquiries' });
  }
};

// @desc    Get single inquiry details
// @route   GET /api/admin/inquiries/:id
// @access  Private/Admin
export const getInquiryById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const inquiry = await Inquiry.findById(id)
      .populate('recipientId', 'name email role avatarUrl avatarOptions gender phone')
      .populate('propertyId', 'title images price city country address')
      .populate('buyerId', 'name email avatarUrl avatarOptions gender');

    if (!inquiry) {
      res.status(404).json({ message: 'Inquiry not found' });
      return;
    }

    res.json({ inquiry });
  } catch (error: any) {
    adminLogger.error('Get inquiry by id error:', error);
    res.status(500).json({ message: 'Error fetching inquiry' });
  }
};

// @desc    Update inquiry status or add admin notes
// @route   PATCH /api/admin/inquiries/:id
// @access  Private/Admin
export const updateInquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const { status, adminNotes } = req.body;

    const updates: any = {};
    if (status) {
      updates.status = status;
      if (status === 'read' && !updates.readAt) {
        updates.readAt = new Date();
      }
      if (status === 'replied' && !updates.repliedAt) {
        updates.repliedAt = new Date();
      }
    }
    if (adminNotes !== undefined) {
      updates.adminNotes = adminNotes;
    }

    const inquiry = await Inquiry.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('recipientId', 'name email role avatarUrl avatarOptions gender')
      .populate('propertyId', 'title images price city country');

    if (!inquiry) {
      res.status(404).json({ message: 'Inquiry not found' });
      return;
    }

    res.json({
      message: 'Inquiry updated successfully',
      inquiry,
    });
  } catch (error: any) {
    adminLogger.error('Update inquiry error:', error);
    res.status(500).json({ message: 'Error updating inquiry' });
  }
};

// @desc    Delete inquiry
// @route   DELETE /api/admin/inquiries/:id
// @access  Private/Admin
export const deleteInquiry = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const inquiry = await Inquiry.findByIdAndDelete(id);
    if (!inquiry) {
      res.status(404).json({ message: 'Inquiry not found' });
      return;
    }

    res.json({ message: 'Inquiry deleted successfully' });
  } catch (error: any) {
    adminLogger.error('Delete inquiry error:', error);
    res.status(500).json({ message: 'Error deleting inquiry' });
  }
};

// @desc    Bulk update inquiry status
// @route   PATCH /api/admin/inquiries/bulk-status
// @access  Private/Admin
export const bulkUpdateInquiryStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { inquiryIds, status } = req.body;

    if (!inquiryIds || !Array.isArray(inquiryIds) || inquiryIds.length === 0) {
      res.status(400).json({ message: 'Inquiry IDs array is required' });
      return;
    }

    if (!status || !['new', 'read', 'replied', 'archived'].includes(status)) {
      res.status(400).json({ message: 'Valid status is required' });
      return;
    }

    const updates: any = { status };
    if (status === 'read') updates.readAt = new Date();
    if (status === 'replied') updates.repliedAt = new Date();

    const result = await Inquiry.updateMany(
      { _id: { $in: inquiryIds } },
      updates
    );

    res.json({
      message: `${result.modifiedCount} inquiries updated to ${status}`,
      modifiedCount: result.modifiedCount,
    });
  } catch (error: any) {
    adminLogger.error('Bulk update inquiry status error:', error);
    res.status(500).json({ message: 'Error updating inquiries' });
  }
};

// @desc    Get inquiry statistics
// @route   GET /api/admin/inquiries/stats
// @access  Private/Admin
export const getInquiryStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      totalInquiries,
      newInquiries,
      todayInquiries,
      weekInquiries,
    ] = await Promise.all([
      Inquiry.countDocuments(),
      Inquiry.countDocuments({ status: 'new' }),
      Inquiry.countDocuments({
        createdAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      }),
      Inquiry.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      }),
    ]);

    // Get counts by type
    const byType = await Inquiry.aggregate([
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]);

    // Get counts by status
    const byStatus = await Inquiry.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    // Get top agents by inquiries received
    const topAgents = await Inquiry.aggregate([
      { $group: { _id: '$recipientId', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'agent',
        },
      },
      { $unwind: '$agent' },
      {
        $project: {
          _id: 1,
          count: 1,
          name: '$agent.name',
          email: '$agent.email',
          avatarUrl: '$agent.avatarUrl',
        },
      },
    ]);

    res.json({
      overview: {
        totalInquiries,
        newInquiries,
        todayInquiries,
        weekInquiries,
      },
      byType: byType.reduce((acc: any, item: any) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      byStatus: byStatus.reduce((acc: any, item: any) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      topAgents,
    });
  } catch (error: any) {
    adminLogger.error('Get inquiry stats error:', error);
    res.status(500).json({ message: 'Error fetching inquiry stats' });
  }
};
