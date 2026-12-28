import { currentPlanFeatures } from '../utils/planFeatures';
import express, { Request, Response } from 'express';
import Product from '../models/Product';
import { protect } from '../middleware/auth';
import { requireConfirmedChange } from '../modules/identity';
import { requirePermission } from '../shared/authorization';
import { pickFields } from '../shared/validation';
import { apiLogger } from '../utils/logger';
import { resolveId } from '../utils/idObfuscation';
import { clearResidenceTermsCache } from '../services/developments/billing/residenceTerms';

/** The fields staff may set on a product; everything else in a request is ignored. */
const PRODUCT_FIELDS = [
  'productId', 'name', 'description', 'type', 'tier', 'price', 'currency', 'billingPeriod', 'durationDays',
  'googlePlayProductId', 'appStoreProductId', 'externalProductId', 'externalPriceId', 'trialPeriodDays', 'hasFreeTrial',
  'gracePeriodDays', 'features', 'targetRole', 'displayOrder', 'badge', 'badgeColor', 'highlighted', 'cardStyle',
  'isActive', 'isVisible', 'maxActiveSubscriptions', 'listingsLimit', 'promotionCoupons', 'premiumCoupons',
  'highlightedCoupons', 'featuredCoupons', 'agentCoupons', 'teamMembersLimit', 'includedBuildings', 'residencesPerYear',
  'aiMessagesLimit', 'aiInsightsLimit', 'imageDescriptionLimit', 'roomStyleLimit', 'savedSearchesLimit',
  'earlyAccessListings', 'advancedMarketInsights',
] as const;

const router = express.Router();

// ============================================================================
// PUBLIC ROUTES
// ============================================================================

/**
 * @desc    Get all active/visible products
 * @route   GET /api/products
 * @access  Public
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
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
        features: currentPlanFeatures(product.features),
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
});

// ============================================================================
// ADMIN ROUTES (Protected) - MUST be defined BEFORE /:id route
// ============================================================================

/**
 * @desc    Get all products (including inactive) - Admin only
 * @route   GET /api/products/admin/all
 * @access  Private/Admin
 */
router.get('/admin/all', protect, requirePermission('billing.manage'), async (_req: Request, res: Response): Promise<void> => {
  try {
    const products = await Product.find().sort({ displayOrder: 1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: products.length,
      products,
    });
  } catch (error: any) {
    apiLogger.error('Error fetching all products:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch products',
      error: error.message,
    });
  }
});

/**
 * @desc    Create product - Admin only
 * @route   POST /api/products/admin
 * @access  Private/Admin
 */
router.post('/admin', protect, requirePermission('billing.manage'), requireConfirmedChange, async (req: Request, res: Response): Promise<void> => {
  try {
    const product = await Product.create(pickFields(req.body, PRODUCT_FIELDS));

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product,
    });
  } catch (error: any) {
    apiLogger.error('Error creating product:', error);

    if (error.code === 11000) {
      res.status(400).json({
        success: false,
        message: 'Product with this productId already exists',
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Failed to create product',
      error: error.message,
    });
  }
});

/**
 * @desc    Update product - Admin only
 * @route   PUT /api/products/admin/:id
 * @access  Private/Admin
 */
router.put('/admin/:id', protect, requirePermission('billing.manage'), requireConfirmedChange, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = resolveId(req.params.id as string);
    if (!id) {
      res.status(400).json({ success: false, message: 'Invalid product ID' });
      return;
    }
    const updateData = pickFields(req.body, PRODUCT_FIELDS);

    // Log the update attempt for debugging
    apiLogger.info(`📝 Product update request - ID: ${id}`);
    apiLogger.info('📝 Update data:', JSON.stringify(updateData, null, 2));

    const product = await Product.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!product) {
      apiLogger.error(`❌ Product not found: ${id}`);
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    apiLogger.info(`✅ Product updated successfully: ${product.productId}`);
    // Residence rules read their numbers from products; use the new ones at once.
    clearResidenceTermsCache();
    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product,
    });
  } catch (error: any) {
    apiLogger.error('❌ Error updating product:', error);
    apiLogger.error('Error details:', error.message);
    if (error.errors) {
      apiLogger.error('Validation errors:', JSON.stringify(error.errors, null, 2));
    }
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message,
      validationErrors: error.errors ? Object.keys(error.errors) : undefined,
    });
  }
});

/**
 * @desc    Delete product - Admin only
 * @route   DELETE /api/products/admin/:id
 * @access  Private/Admin
 */
router.delete('/admin/:id', protect, requirePermission('billing.manage'), requireConfirmedChange, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = resolveId(req.params.id as string);
    if (!id) {
      res.status(400).json({ success: false, message: 'Invalid product ID' });
      return;
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error: any) {
    apiLogger.error('Error deleting product:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete product',
      error: error.message,
    });
  }
});

/**
 * @desc    Toggle product visibility - Admin only
 * @route   PATCH /api/products/admin/:id/visibility
 * @access  Private/Admin
 */
router.patch('/admin/:id/visibility', protect, requirePermission('billing.manage'), requireConfirmedChange, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = resolveId(req.params.id as string);
    if (!id) {
      res.status(400).json({ success: false, message: 'Invalid product ID' });
      return;
    }

    const product = await Product.findById(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    product.isVisible = !product.isVisible;
    await product.save();

    res.status(200).json({
      success: true,
      message: `Product ${product.isVisible ? 'shown' : 'hidden'}`,
      product,
    });
  } catch (error: any) {
    apiLogger.error('Error toggling product visibility:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle product visibility',
      error: error.message,
    });
  }
});

/**
 * @desc    Toggle product active status - Admin only
 * @route   PATCH /api/products/admin/:id/status
 * @access  Private/Admin
 */
router.patch('/admin/:id/status', protect, requirePermission('billing.manage'), requireConfirmedChange, async (req: Request, res: Response): Promise<void> => {
  try {
    const id = resolveId(req.params.id as string);
    if (!id) {
      res.status(400).json({ success: false, message: 'Invalid product ID' });
      return;
    }

    const product = await Product.findById(id);

    if (!product) {
      res.status(404).json({
        success: false,
        message: 'Product not found',
      });
      return;
    }

    product.isActive = !product.isActive;
    await product.save();

    res.status(200).json({
      success: true,
      message: `Product ${product.isActive ? 'activated' : 'deactivated'}`,
      product,
    });
  } catch (error: any) {
    apiLogger.error('Error toggling product status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to toggle product status',
      error: error.message,
    });
  }
});

// ============================================================================
// PUBLIC ROUTE - Get single product (MUST be AFTER /admin routes)
// ============================================================================

/**
 * @desc    Get a single product by ID or productId
 * @route   GET /api/products/:id
 * @access  Public
 */
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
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
        features: currentPlanFeatures(product.features),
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
});

export default router;
