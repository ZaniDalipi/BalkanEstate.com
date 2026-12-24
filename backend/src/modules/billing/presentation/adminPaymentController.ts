import { Request, Response } from 'express';
import Subscription from '../infrastructure/models/Subscription';
import PaymentRecord from '../infrastructure/models/PaymentRecord';
import { adminLogger } from '../../../infrastructure/logging/logger';
import { getObjectIdParam } from '../../../shared/utils/validateParams';
import { escapeRegex } from '../../../shared/utils/escapeRegex';

/**
 * @desc    Get all payment records with pagination and filters
 * @route   GET /api/admin/payments
 * @access  Admin
 */
export const getAllPayments = async (req: Request, res: Response): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    // Filters
    const status = req.query.status as string;
    const store = req.query.store as string;
    const search = req.query.search as string;
    const startDate = req.query.startDate as string;
    const endDate = req.query.endDate as string;

    // Build query
    const query: any = {};
    if (status) query.status = status;
    if (store) query.store = store;
    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) query.transactionDate.$gte = new Date(startDate);
      if (endDate) query.transactionDate.$lte = new Date(endDate);
    }

    // Search by email or transaction ID
    if (search) {
      const safeSearch = escapeRegex(String(search));
      query.$or = [
        { userEmail: { $regex: safeSearch, $options: 'i' } },
        { userName: { $regex: safeSearch, $options: 'i' } },
        { storeTransactionId: { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [payments, total, totalAmount] = await Promise.all([
      PaymentRecord.find(query)
        .populate('userId', 'email name')
        .sort({ transactionDate: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      PaymentRecord.countDocuments(query),
      PaymentRecord.aggregate([
        { $match: { ...query, status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      success: true,
      payments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      summary: {
        totalAmount: totalAmount[0]?.total || 0,
        totalTransactions: total,
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting payments:', error);
    res.status(500).json({ message: 'Error getting payments' });
  }
};

/**
 * @desc    Get payment details by ID
 * @route   GET /api/admin/payments/:id
 * @access  Admin
 */
export const getPaymentById = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    const payment = await PaymentRecord.findById(id)
      .populate('userId', 'email name phone role')
      .populate('subscriptionId', 'plan status startDate endDate')
      .lean();

    if (!payment) {
      res.status(404).json({ message: 'Payment not found' });
      return;
    }

    res.json({
      success: true,
      payment,
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting payment:', error);
    res.status(500).json({ message: 'Error getting payment' });
  }
};

/**
 * @desc    Get payment/subscription statistics
 * @route   GET /api/admin/payments/stats
 * @access  Admin
 */
export const getPaymentStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const endOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);

    const [
      totalRevenue,
      monthlyRevenue,
      lastMonthRevenue,
      activeSubscriptions,
      recentPayments,
      paymentsByStore,
      subscriptionsByStatus,
    ] = await Promise.all([
      // Total revenue all time
      PaymentRecord.aggregate([
        { $match: { status: 'completed', transactionType: 'charge' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      // This month's revenue
      PaymentRecord.aggregate([
        {
          $match: {
            status: 'completed',
            transactionType: 'charge',
            transactionDate: { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      // Last month's revenue
      PaymentRecord.aggregate([
        {
          $match: {
            status: 'completed',
            transactionType: 'charge',
            transactionDate: { $gte: startOfLastMonth, $lte: endOfLastMonth },
          },
        },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      // Active subscriptions count
      Subscription.countDocuments({ status: 'active' }),
      // Recent 10 payments
      PaymentRecord.find({ status: 'completed' })
        .populate('userId', 'email name')
        .sort({ transactionDate: -1 })
        .limit(10)
        .lean(),
      // Payments by store
      PaymentRecord.aggregate([
        { $match: { status: 'completed' } },
        { $group: { _id: '$store', count: { $sum: 1 }, total: { $sum: '$amount' } } },
      ]),
      // Subscriptions by status
      Subscription.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      success: true,
      stats: {
        totalRevenue: totalRevenue[0]?.total || 0,
        monthlyRevenue: monthlyRevenue[0]?.total || 0,
        lastMonthRevenue: lastMonthRevenue[0]?.total || 0,
        activeSubscriptions,
        recentPayments,
        paymentsByStore: paymentsByStore.reduce((acc, curr) => {
          acc[curr._id] = { count: curr.count, total: curr.total };
          return acc;
        }, {} as Record<string, { count: number; total: number }>),
        subscriptionsByStatus: subscriptionsByStatus.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {} as Record<string, number>),
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting payment stats:', error);
    res.status(500).json({ message: 'Error getting payment stats' });
  }
};
