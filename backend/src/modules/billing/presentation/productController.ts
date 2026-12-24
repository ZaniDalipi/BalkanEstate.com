import { Request, Response } from 'express';
import Product from '../infrastructure/models/Product';
import { apiLogger } from '../../../infrastructure/logging/logger';

/**
 * @desc    Get all active/visible products
 * @route   GET /api/products
 * @access  Public
 */
export const listProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { store, active, role } = req.query;

    const query: any = {};

    // Filter by active status (default to true for public API)
    query.isActive = active === 'false' ? false : true;
    query.isVisible = true;

    // Filter by target role if specified
    if (role && typeof role === 'string') {
      query.$or = [
        { targetRole: role },
        { targetRole: 'all' },
      ];
    }

    const products = await Product.find(query).sort({ displayOrder: 1, price: 1 });

    // Filter by store if specified
    let filteredProducts = products;
    if (store === 'google') {
      filteredProducts = products.filter((p) => p.googlePlayProductId);
    } else if (store === 'apple') {
      filteredProducts = products.filter((p) => p.appStoreProductId);
    } else if (store === 'web') {
      filteredProducts = products.filter((p) => p.externalProductId || p.type === 'subscription');
    }

    res.status(200).json({
      success: true,
      count: filteredProducts.length,
      products: filteredProducts.map((product) => ({
        id: product._id,
        productId: product.productId,
        name: product.name,
        description: product.description,
        price: product.price,
        currency: product.currency,
        billingPeriod: product.billingPeriod,
        trialPeriodDays: product.trialPeriodDays,
        features: product.features,
        targetRole: product.targetRole,
        displayOrder: product.displayOrder,
        badge: product.badge,
        badgeColor: product.badgeColor,
        highlighted: product.highlighted,
        cardStyle: product.cardStyle,
        listingsLimit: product.listingsLimit,
        promotionCoupons: product.promotionCoupons,
        // Promotion coupon breakdown
        premiumCoupons: product.premiumCoupons,
        highlightedCoupons: product.highlightedCoupons,
        featuredCoupons: product.featuredCoupons,
        // Agency-specific
        agentCoupons: product.agentCoupons,
        savedSearchesLimit: product.savedSearchesLimit,
        aiMessagesLimit: product.aiMessagesLimit,
        aiInsightsLimit: product.aiInsightsLimit,
        imageDescriptionLimit: product.imageDescriptionLimit,
        teamMembersLimit: product.teamMembersLimit,
        includedBuildings: product.includedBuildings,
        residencesPerYear: product.residencesPerYear,
        store: {
          google: product.googlePlayProductId,
          apple: product.appStoreProductId,
          web: product.externalProductId,
        },
      })),
    });
  } catch (error: any) {
    apiLogger.error('Error getting products:', error);
    res.status(500).json({ success: false, message: 'Error getting products', error: error.message });
  }
};

/**
 * @desc    Get a single product by ID or productId
 * @route   GET /api/products/:id
 * @access  Public
 */
export const getProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const product = await Product.findOne({
      $or: [{ _id: id }, { productId: id }],
      isActive: true,
      isVisible: true,
    });

    if (!product) {
      res.status(404).json({ success: false, message: 'Product not found' });
      return;
    }

    res.status(200).json({
      success: true,
      product: {
        id: product._id,
        productId: product.productId,
        name: product.name,
        description: product.description,
        price: product.price,
        currency: product.currency,
        billingPeriod: product.billingPeriod,
        trialPeriodDays: product.trialPeriodDays,
        gracePeriodDays: product.gracePeriodDays,
        features: product.features,
        targetRole: product.targetRole,
        displayOrder: product.displayOrder,
        badge: product.badge,
        badgeColor: product.badgeColor,
        highlighted: product.highlighted,
        cardStyle: product.cardStyle,
        listingsLimit: product.listingsLimit,
        promotionCoupons: product.promotionCoupons,
        // Promotion coupon breakdown
        premiumCoupons: product.premiumCoupons,
        highlightedCoupons: product.highlightedCoupons,
        featuredCoupons: product.featuredCoupons,
        // Agency-specific
        agentCoupons: product.agentCoupons,
        savedSearchesLimit: product.savedSearchesLimit,
        aiMessagesLimit: product.aiMessagesLimit,
        aiInsightsLimit: product.aiInsightsLimit,
        imageDescriptionLimit: product.imageDescriptionLimit,
        teamMembersLimit: product.teamMembersLimit,
        includedBuildings: product.includedBuildings,
        residencesPerYear: product.residencesPerYear,
        store: {
          google: product.googlePlayProductId,
          apple: product.appStoreProductId,
          web: product.externalProductId,
        },
      },
    });
  } catch (error: any) {
    apiLogger.error('Error getting product:', error);
    res.status(500).json({ success: false, message: 'Error getting product', error: error.message });
  }
};
