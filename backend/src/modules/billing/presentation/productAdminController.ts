import { Request, Response } from 'express';
import Product from '../infrastructure/models/Product';
import { apiLogger } from '../../../infrastructure/logging/logger';
import { resolveId } from '../../../shared/utils/idObfuscation';
import { clearResidenceTermsCache } from '../../residences';
import { pickFields } from '../../../shared/validation';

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

/**
 * @desc    Get all products (including inactive) - Admin only
 * @route   GET /api/products/admin/all
 * @access  Private/Admin
 */
export const listAllProductsAdmin = async (_req: Request, res: Response): Promise<void> => {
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
};

/**
 * @desc    Create product - Admin only
 * @route   POST /api/products/admin
 * @access  Private/Admin
 */
export const createProduct = async (req: Request, res: Response): Promise<void> => {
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
};

/**
 * @desc    Update product - Admin only
 * @route   PUT /api/products/admin/:id
 * @access  Private/Admin
 */
export const updateProduct = async (req: Request, res: Response): Promise<void> => {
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
};

/**
 * @desc    Delete product - Admin only
 * @route   DELETE /api/products/admin/:id
 * @access  Private/Admin
 */
export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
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
};

/**
 * @desc    Toggle product visibility - Admin only
 * @route   PATCH /api/products/admin/:id/visibility
 * @access  Private/Admin
 */
export const setProductVisibility = async (req: Request, res: Response): Promise<void> => {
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
};

/**
 * @desc    Toggle product active status - Admin only
 * @route   PATCH /api/products/admin/:id/status
 * @access  Private/Admin
 */
export const setProductStatus = async (req: Request, res: Response): Promise<void> => {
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
};
