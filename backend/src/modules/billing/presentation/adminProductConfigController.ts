import { Request, Response } from 'express';
import Product from '../infrastructure/models/Product';
import { adminLogger } from '../../../infrastructure/logging/logger';

/**
 * @desc    Get Product configuration (for understanding tier limits)
 * @route   GET /api/admin/subscriptions/product-config/:productId
 * @access  Admin
 */
export const getProductConfig = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId } = req.params;

    if (!productId) {
      res.status(400).json({ message: 'productId is required' });
      return;
    }

    const product = await Product.findOne({ productId }).lean();
    if (!product) {
      res.status(404).json({ message: `Product not found: ${productId}` });
      return;
    }

    res.json({
      success: true,
      product: {
        productId: product.productId,
        name: product.name,
        tier: product.tier,
        listingsLimit: product.listingsLimit,
        billingPeriod: product.billingPeriod,
        price: product.price,
        currency: product.currency,
        isActive: product.isActive,
        isVisible: product.isVisible,
        promotionCoupons: product.promotionCoupons,
      },
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting product config:', error);
    res.status(500).json({ message: 'Error getting product config' });
  }
};

/**
 * @desc    List all products (for testing)
 * @route   GET /api/admin/subscriptions/products
 * @access  Admin
 */
export const getAllProducts = async (_req: Request, res: Response): Promise<void> => {
  try {
    const products = await Product.find({}).lean() as any[];

    res.json({
      success: true,
      products: products.map((p: any) => ({
        productId: p.productId,
        name: p.name,
        tier: p.tier,
        listingsLimit: p.listingsLimit,
        billingPeriod: p.billingPeriod,
        price: p.price,
        isActive: p.isActive,
        isVisible: p.isVisible,
      })),
    });
  } catch (error: any) {
    adminLogger.error('[Admin] Error getting products:', error);
    res.status(500).json({ message: 'Error getting products' });
  }
};
