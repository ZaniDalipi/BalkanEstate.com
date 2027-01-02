import { pickFields } from '../../../shared/validation';
import { Request, Response } from 'express';
import PromotionPlan from '../infrastructure/models/PromotionPlan';
import { promotionLogger } from '../../../infrastructure/logging/logger';
import { invalidateCache } from '../../../infrastructure/cache/responseCache';
import { getObjectIdParam } from '../../../shared/utils/validateParams';

// Get all promotion plans (public)
// Filters out expired special offers and plans outside their availability window
export const getPromotionPlans = async (req: Request, res: Response) => {
  try {
    const { category } = req.query;
    const now = new Date();

    const filter: any = {
      isActive: true,
      isVisible: true,
      // Exclude special offers that haven't started yet or have expired
      $or: [
        { isSpecialOffer: { $ne: true } },
        {
          isSpecialOffer: true,
          $and: [
            { $or: [{ availableFrom: { $exists: false } }, { availableFrom: null }, { availableFrom: { $lte: now } }] },
            { $or: [{ availableTo: { $exists: false } }, { availableTo: null }, { availableTo: { $gte: now } }] },
          ],
        },
      ],
    };
    if (category) {
      filter.category = category;
    }

    const plans = await PromotionPlan.find(filter).sort({ isSpecialOffer: -1, category: 1, displayOrder: 1 });

    res.json({ plans });
  } catch (error) {
    promotionLogger.error('Error fetching promotion plans:', error);
    res.status(500).json({ error: 'Failed to fetch promotion plans' });
  }
};

// Get all promotion plans for admin (includes inactive)
export const getAdminPromotionPlans = async (req: Request, res: Response) => {
  try {
    const plans = await PromotionPlan.find().sort({ category: 1, displayOrder: 1 });
    res.json({ plans });
  } catch (error) {
    promotionLogger.error('Error fetching admin promotion plans:', error);
    res.status(500).json({ error: 'Failed to fetch promotion plans' });
  }
};

/** The fields staff may set on a promotion plan. */
const PLAN_FIELDS = [
  'category', 'tier', 'name', 'description', 'icon', 'pricing', 'isAddOn', 'features', 'visibilityMultiplier',
  'displayOrder', 'badge', 'badgeColor', 'highlighted', 'cardStyle', 'isSpecialOffer', 'availableFrom', 'availableTo',
  'originalPriceMultiplier', 'offerLabel', 'isActive', 'isVisible',
] as const;

// Create a new promotion plan (admin only)
export const createPromotionPlan = async (req: Request, res: Response) => {
  try {
    // Validate special offer date range
    if (req.body.isSpecialOffer && req.body.availableFrom && req.body.availableTo) {
      const from = new Date(req.body.availableFrom);
      const to = new Date(req.body.availableTo);
      if (to <= from) {
        res.status(400).json({ message: 'End date must be after start date' });
        return;
      }
    }

    const plan = new PromotionPlan(pickFields(req.body, PLAN_FIELDS));
    await plan.save();

    // Invalidate promotion plans cache so changes appear immediately
    invalidateCache('/api/promotion-plans');
    invalidateCache('/api/promotions/tiers');

    res.status(201).json({ plan });
  } catch (error) {
    promotionLogger.error('Error creating promotion plan:', error);
    res.status(500).json({ error: 'Failed to create promotion plan' });
  }
};

// Update a promotion plan (admin only)
export const updatePromotionPlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;

    // Validate special offer date range
    if (req.body.isSpecialOffer && req.body.availableFrom && req.body.availableTo) {
      const from = new Date(req.body.availableFrom);
      const to = new Date(req.body.availableTo);
      if (to <= from) {
        res.status(400).json({ message: 'End date must be after start date' });
        return;
      }
    }

    const plan = await PromotionPlan.findByIdAndUpdate(
      id,
      { $set: pickFields(req.body, PLAN_FIELDS) },
      { new: true, runValidators: true }
    );

    if (!plan) {
      res.status(404).json({ error: 'Promotion plan not found' });
      return;
    }

    // Invalidate promotion plans cache so changes appear immediately
    invalidateCache('/api/promotion-plans');
    invalidateCache('/api/promotions/tiers');

    res.json({ plan });
  } catch (error) {
    promotionLogger.error('Error updating promotion plan:', error);
    res.status(500).json({ error: 'Failed to update promotion plan' });
  }
};

// Delete a promotion plan (admin only)
export const deletePromotionPlan = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const plan = await PromotionPlan.findByIdAndDelete(id);

    if (!plan) {
      res.status(404).json({ error: 'Promotion plan not found' });
      return;
    }

    // Invalidate promotion plans cache so deletion is reflected immediately
    invalidateCache('/api/promotion-plans');
    invalidateCache('/api/promotions/tiers');

    res.json({ message: 'Promotion plan deleted successfully' });
  } catch (error) {
    promotionLogger.error('Error deleting promotion plan:', error);
    res.status(500).json({ error: 'Failed to delete promotion plan' });
  }
};

// Toggle plan active status (admin only)
export const togglePromotionPlanStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const id = getObjectIdParam(req, res, 'id');
    if (!id) return;
    const plan = await PromotionPlan.findById(id);

    if (!plan) {
      res.status(404).json({ error: 'Promotion plan not found' });
      return;
    }

    plan.isActive = !plan.isActive;
    await plan.save();

    // Invalidate promotion plans cache so status change is reflected immediately
    invalidateCache('/api/promotion-plans');
    invalidateCache('/api/promotions/tiers');

    res.json({ plan });
  } catch (error) {
    promotionLogger.error('Error toggling promotion plan status:', error);
    res.status(500).json({ error: 'Failed to toggle plan status' });
  }
};

// Seed default promotion plans (admin utility)
export const seedPromotionPlans = async (req: Request, res: Response): Promise<void> => {
  try {
    // Check for force parameter to override existing data
    const { force } = req.query;

    const defaultPlans = [
      // Listing promotion plans
      {
        category: 'listing',
        tier: 'featured',
        name: 'Featured',
        description: 'Priority in search',
        icon: '⭐',
        pricing: { duration7: 9, duration30: 29, duration90: 69 },
        features: ['Top of search', 'Featured badge'],
        displayOrder: 1,
        isAddOn: false,
        highlighted: false,
        isActive: true,
        isVisible: true,
        cardStyle: {
          gradientFrom: 'purple-50',
          gradientTo: 'purple-100/50',
          borderColor: 'purple-200',
          iconBgColor: 'purple-500',
          priceColor: 'purple-600',
        },
      },
      {
        category: 'listing',
        tier: 'highlight',
        name: 'Highlight',
        description: 'Stand out',
        icon: '💎',
        pricing: { duration7: 19, duration30: 49, duration90: 119 },
        features: ['Featured benefits', 'Colored highlight'],
        displayOrder: 2,
        badge: 'Popular',
        highlighted: true,
        isAddOn: false,
        isActive: true,
        isVisible: true,
        cardStyle: {
          gradientFrom: 'cyan-50',
          gradientTo: 'cyan-100/50',
          borderColor: 'cyan-300',
          iconBgColor: 'gradient-to-br from-cyan-400 to-blue-500',
          priceColor: 'cyan-600',
        },
      },
      {
        category: 'listing',
        tier: 'premium',
        name: 'Premium',
        description: 'Homepage featured',
        icon: '🏆',
        pricing: { duration7: 39, duration30: 99, duration90: 229 },
        features: ['Highlight benefits', 'Homepage carousel'],
        displayOrder: 3,
        isAddOn: false,
        highlighted: false,
        isActive: true,
        isVisible: true,
        cardStyle: {
          gradientFrom: 'amber-50',
          gradientTo: 'yellow-100/50',
          borderColor: 'amber-200',
          iconBgColor: 'gradient-to-br from-amber-400 to-yellow-500',
          priceColor: 'amber-600',
        },
      },
      // Agency Featured - Single weekly package shown everywhere
      {
        category: 'agency',
        tier: 'featured',
        name: 'Featured Agency',
        description: 'Featured everywhere on the platform',
        icon: '🏢',
        pricing: { duration7: 6.99, duration14: 11.99, duration28: 24.99, duration90: 49.99 },
        features: [
          'Featured in agency directory',
          'Priority in search results',
          'Homepage agency carousel',
          'Featured badge on profile',
          'Boosted visibility everywhere',
        ],
        displayOrder: 1,
        isAddOn: false,
        highlighted: true,
        badge: 'Popular',
        isActive: true,
        isVisible: true,
        cardStyle: {
          gradientFrom: 'amber-50',
          gradientTo: 'orange-50',
          borderColor: 'amber-300',
          iconBgColor: 'gradient-to-br from-amber-400 to-orange-500',
          priceColor: 'amber-600',
        },
      },
    ];

    if (force === 'true') {
      // Delete existing plans and insert new ones
      await PromotionPlan.deleteMany({});
      await PromotionPlan.insertMany(defaultPlans);
      res.json({ message: 'Promotion plans force-seeded successfully (replaced all)', count: defaultPlans.length });
      return;
    }

    // Check if plans already exist
    const existingCount = await PromotionPlan.countDocuments();
    if (existingCount > 0) {
      // Upsert mode - update existing, add new
      for (const plan of defaultPlans) {
        await PromotionPlan.findOneAndUpdate(
          { category: plan.category, tier: plan.tier, name: plan.name },
          plan,
          { upsert: true, new: true }
        );
      }
      res.json({ message: 'Promotion plans updated successfully', count: defaultPlans.length });
      return;
    }

    await PromotionPlan.insertMany(defaultPlans);
    res.json({ message: 'Promotion plans seeded successfully', count: defaultPlans.length });
  } catch (error) {
    promotionLogger.error('Error seeding promotion plans:', error);
    res.status(500).json({ error: 'Failed to seed promotion plans' });
  }
};
