import { sameId } from '../../../shared/authorization';
import { isAdminRole } from '../../../shared/authorization/adminRoles';
import { Request, Response } from 'express';
import { pagingOf } from '../../../shared/utils/paging';
import {
  createPropertyValuation,
  getUserValuations,
  getValuationById,
  getCityValuationStats,
} from '../application/propertyValuationService';
import { clientIpOf } from '../../../infrastructure/security/clientIp';
import { ESTIMATE_FIELDS } from '../domain/estimateInput';
import { answerAppError } from '../../../shared/http/coded';
import { readFields } from '../../../shared/validation';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam, getParam } from '../../../shared/utils/validateParams';

/**
 * @desc    Create a new property valuation
 * @route   POST /api/valuations
 * @access  Public
 */
export const createValuationController = async (req: Request, res: Response): Promise<void> => {
  try {
    const input = readFields(req.body, ESTIMATE_FIELDS);
    const valuation = await createPropertyValuation({
      ...input,
      userId: req.user?._id ? String(req.user._id) : undefined,
      visitor: clientIpOf(req),
    });

    res.status(201).json({
      success: true,
      data: valuation,
    });
  } catch (error: any) {
    if (answerAppError(error, res)) return;
    apiLogger.error('Error creating property valuation:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating property valuation',
    });
  }
};

/**
 * @desc    Get valuation by ID
 * @route   GET /api/valuations/:id
 * @access  Public
 */
export const getValuationController = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const valuation = await getValuationById(id);

    // A visitor's valuation is found by its link; one made while signed in belongs to that account.
    const isPrivate = !!valuation?.userId && !sameId(valuation.userId, req.user?._id) && !isAdminRole(req.user?.role);
    if (!valuation || isPrivate) {
      res.status(404).json({
        success: false,
        message: 'Valuation not found',
      });
      return;
    }

    res.json({
      success: true,
      data: valuation,
    });
  } catch (error: any) {
    apiLogger.error('Error fetching valuation:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching valuation',
    });
  }
};

/**
 * @desc    Get user's valuation history
 * @route   GET /api/valuations/history
 * @access  Private
 */
export const getValuationHistoryController = async (req: Request, res: Response): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
      return;
    }

    const userId = (req.user as any)._id.toString();
    const { limit } = pagingOf(req.query, 10);

    const valuations = await getUserValuations(userId, limit);

    res.json({
      success: true,
      count: valuations.length,
      data: valuations,
    });
  } catch (error: any) {
    apiLogger.error('Error fetching valuation history:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching valuation history',
    });
  }
};

/**
 * @desc    Get valuation statistics for a city
 * @route   GET /api/valuations/stats/:city/:country
 * @access  Public
 */
export const getCityStatsController = async (req: Request, res: Response): Promise<void> => {
  try {
    const city = getParam(req, 'city');
    const country = getParam(req, 'country');

    if (!city || !country) {
      res.status(400).json({
        success: false,
        message: 'City and country are required',
      });
      return;
    }

    const stats = await getCityValuationStats(city, country);

    res.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    apiLogger.error('Error fetching city valuation stats:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching city statistics',
    });
  }
};
