import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { IAgency } from '../infrastructure/models/Agency';
import { User } from '../../users/models';
import { Inquiry } from '../../messaging/models';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { parsePagination } from './agencyDashboardShared';

// @desc    Get inquiries for agency properties with filtering and pagination
// @route   GET /api/agency-dashboard/:agencyId/inquiries
// @access  Private (Agency owner/admin)
export const getInquiries = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const { page, limit, skip } = parsePagination(req.query);
    const { status, type, agentId } = req.query;

    const agentUserIds = agency.agents.map((id) => new mongoose.Types.ObjectId(String(id)));

    const filter: any = {
      recipientId: { $in: agentUserIds },
    };

    if (status && typeof status === 'string') {
      filter.status = status;
    }

    if (type && typeof type === 'string') {
      filter.type = type;
    }

    if (agentId && typeof agentId === 'string') {
      const isAgencyAgent = agency.agents.some(
        (id) => String(id) === agentId
      );
      if (isAgencyAgent) {
        filter.recipientId = new mongoose.Types.ObjectId(agentId);
      }
    }

    const [inquiries, total] = await Promise.all([
      Inquiry.find(filter)
        .select(
          'type status buyerName buyerEmail message subject propertyId propertyTitle recipientId recipientName createdAt readAt repliedAt'
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Inquiry.countDocuments(filter),
    ]);

    res.status(200).json({
      inquiries,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    agencyLogger.error('Get inquiries error:', error);
    res.status(500).json({ message: 'Error fetching inquiries' });
  }
};

// @desc    Assign/reassign an inquiry to a specific agent in the agency
// @route   PUT /api/agency-dashboard/:agencyId/inquiries/:inquiryId/assign
// @access  Private (Agency owner/admin)
export const assignInquiry = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;

    const inquiryId = getObjectIdParam(req, res, 'inquiryId');
    if (!inquiryId) return;

    // Whitelist allowed body fields
    const { assignToAgentId } = req.body;

    if (!assignToAgentId || typeof assignToAgentId !== 'string') {
      res.status(400).json({ message: 'assignToAgentId is required' });
      return;
    }

    if (
      !mongoose.Types.ObjectId.isValid(assignToAgentId) ||
      !/^[a-fA-F0-9]{24}$/.test(assignToAgentId)
    ) {
      res.status(400).json({ message: 'Invalid assignToAgentId format' });
      return;
    }

    // Verify target agent belongs to this agency
    const isAgencyAgent = agency.agents.some(
      (id) => String(id) === assignToAgentId
    );
    if (!isAgencyAgent) {
      res.status(400).json({ message: 'Target agent does not belong to this agency' });
      return;
    }

    // Verify inquiry exists and belongs to an agency agent
    const agentUserIds = agency.agents.map((id) => String(id));
    const inquiry = await Inquiry.findOne({
      _id: inquiryId,
      recipientId: { $in: agentUserIds.map((id) => new mongoose.Types.ObjectId(id)) },
    });

    if (!inquiry) {
      res.status(404).json({ message: 'Inquiry not found or does not belong to this agency' });
      return;
    }

    // Get target agent name for the recipientName field
    const targetAgent = await User.findById(assignToAgentId)
      .select('name email')
      .lean();

    if (!targetAgent) {
      res.status(404).json({ message: 'Target agent user not found' });
      return;
    }

    // Update the inquiry assignment
    inquiry.recipientId = new mongoose.Types.ObjectId(assignToAgentId);
    inquiry.recipientName = targetAgent.name;
    inquiry.recipientEmail = targetAgent.email;
    await inquiry.save();

    agencyLogger.info(
      `Inquiry ${inquiryId} reassigned to agent ${assignToAgentId} in agency ${agency._id}`
    );

    res.status(200).json({
      message: 'Inquiry assigned successfully',
      inquiry: {
        id: inquiry._id,
        recipientId: inquiry.recipientId,
        recipientName: inquiry.recipientName,
        status: inquiry.status,
      },
    });
  } catch (error: any) {
    agencyLogger.error('Assign inquiry error:', error);
    res.status(500).json({ message: 'Error assigning inquiry' });
  }
};
