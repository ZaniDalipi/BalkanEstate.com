import { Request, Response } from 'express';
import { pagingOf } from '../utils/paging';
import { activityLogger } from '../services/activityLogger';
import { ActivityCategory, ActivitySeverity } from '../models/ActivityLog';
import { getObjectIdParam } from '../utils/validateParams';

/**
 * @desc    Get activity logs with filters
 * @route   GET /api/admin/activity-logs
 * @access  Private/Admin
 */
export const getActivityLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      category,
      severity,
      userId,
      startDate,
      endDate,
    } = req.query;
    const { page, limit } = pagingOf(req.query, 50);

    const result = await activityLogger.getLogs({
      category: category as ActivityCategory | undefined,
      severity: severity as ActivitySeverity | undefined,
      userId: userId as string | undefined,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error fetching activity logs',
    });
  }
};

/**
 * @desc    Get daily summary of activity
 * @route   GET /api/admin/activity-logs/summary
 * @access  Private/Admin
 */
export const getDailySummary = async (req: Request, res: Response): Promise<void> => {
  try {
    const summary = await activityLogger.getDailySummary();

    res.status(200).json({
      success: true,
      summary,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error fetching activity summary',
    });
  }
};

/**
 * @desc    Get activity logs for a specific user
 * @route   GET /api/admin/activity-logs/user/:userId
 * @access  Private/Admin
 */
export const getUserActivityLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = getObjectIdParam(req, res, 'userId');
    if (!userId) return;
    const { page, limit } = pagingOf(req.query, 50);

    const result = await activityLogger.getLogs({
      userId,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Error fetching user activity logs',
    });
  }
};

export default {
  getActivityLogs,
  getDailySummary,
  getUserActivityLogs,
};
