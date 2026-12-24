import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { IAgency } from '../infrastructure/models/Agency';
import { IUser } from '../../users/models';
import { Notification } from '../../notifications/models';
import { createNotificationWithPush } from '../../notifications';
import { agencyLogger } from '../../../infrastructure/logging/logger';
import { parsePagination } from './agencyDashboardShared';

// @desc    Get team activity feed (notifications for agency members)
// @route   GET /api/agency-dashboard/:agencyId/team-feed
// @access  Private (Agency owner/admin)
export const getTeamFeed = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const { page, limit, skip } = parsePagination(req.query);

    const agentUserIds = agency.agents.map((id) => new mongoose.Types.ObjectId(String(id)));

    // Fetch agency-related notifications for all team members
    const agencyNotificationTypes = [
      'agent_joined_agency',
      'agent_left_agency',
      'agency_join_welcome',
      'agency_coupon_redeemed',
      'new_inquiry',
      'listing_milestone',
      'listing_trending',
      'promotion_success',
    ];

    const filter = {
      userId: { $in: agentUserIds },
      type: { $in: agencyNotificationTypes },
    };

    const [notifications, total] = await Promise.all([
      Notification.find(filter)
        .select('userId type title message icon priority data isRead createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
    ]);

    res.status(200).json({
      feed: notifications,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    agencyLogger.error('Get team feed error:', error);
    res.status(500).json({ message: 'Error fetching team feed' });
  }
};

// @desc    Get team notes (stored as system notifications with team_note data)
// @route   GET /api/agency-dashboard/:agencyId/team-notes
// @access  Private (Agency owner/admin)
export const getTeamNotes = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;
    const { page, limit, skip } = parsePagination(req.query);

    // Team notes are stored as Notification documents with type 'system'
    // and data.agencyId matching the agency, data.isTeamNote = true
    const filter = {
      type: 'system' as const,
      'data.agencyId': String(agency._id),
      'data.isTeamNote': true,
    };

    const [notes, total] = await Promise.all([
      Notification.find(filter)
        .select('userId title message data createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'name email avatarUrl avatarOptions gender')
        .lean(),
      Notification.countDocuments(filter),
    ]);

    res.status(200).json({
      notes,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error: any) {
    agencyLogger.error('Get team notes error:', error);
    res.status(500).json({ message: 'Error fetching team notes' });
  }
};

// @desc    Create a team note visible to all agency members
// @route   POST /api/agency-dashboard/:agencyId/team-notes
// @access  Private (Agency owner/admin)
export const createTeamNote = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const agency = req.agency as IAgency;

    if (!req.user) {
      res.status(401).json({ message: 'Not authorized' });
      return;
    }

    const currentUser = req.user as IUser;

    // Whitelist allowed body fields
    const { title, message } = req.body;

    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      res.status(400).json({ message: 'Title is required' });
      return;
    }

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ message: 'Message is required' });
      return;
    }

    // Validate lengths
    if (title.trim().length > 200) {
      res.status(400).json({ message: 'Title must be 200 characters or less' });
      return;
    }

    if (message.trim().length > 2000) {
      res.status(400).json({ message: 'Message must be 2000 characters or less' });
      return;
    }

    // Create the team note as a Notification document
    // The note is created under the author's userId, with agency context in data
    const note = await createNotificationWithPush({
      userId: currentUser._id,
      type: 'system',
      title: title.trim(),
      message: message.trim(),
      priority: 'normal',
      data: {
        agencyId: String(agency._id),
        agencyName: agency.name,
        isTeamNote: true,
        authorId: String(currentUser._id),
        authorName: currentUser.name,
      },
    });

    agencyLogger.info(
      `Team note created by user ${currentUser._id} for agency ${agency._id}`
    );

    res.status(201).json({
      message: 'Team note created successfully',
      note: {
        id: note._id,
        userId: note.userId,
        title: note.title,
        message: note.message,
        data: note.data,
        createdAt: note.createdAt,
      },
    });
  } catch (error: any) {
    agencyLogger.error('Create team note error:', error);
    res.status(500).json({ message: 'Error creating team note' });
  }
};
