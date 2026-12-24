import express from 'express';
import { protect, restrictTo } from '../../../middleware/auth';
import { createProduct, deleteProduct, listAllProductsAdmin, setProductStatus, setProductVisibility, updateProduct } from './productAdminController';
import { getProduct, listProducts } from './productController';

const router = express.Router();

router.get('/', listProducts);

router.get('/admin/all', protect, restrictTo('admin', 'super_admin'), listAllProductsAdmin);

router.post('/admin', protect, restrictTo('admin', 'super_admin'), createProduct);

router.put('/admin/:id', protect, restrictTo('admin', 'super_admin'), updateProduct);

router.delete('/admin/:id', protect, restrictTo('admin', 'super_admin'), deleteProduct);

router.patch('/admin/:id/visibility', protect, restrictTo('admin', 'super_admin'), setProductVisibility);

router.patch('/admin/:id/status', protect, restrictTo('admin', 'super_admin'), setProductStatus);

router.get('/:id', getProduct);

export default router;
