import { Router } from 'express';

import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { roleMiddleware } from '../../middlewares/roleMiddleware.js';
import { validateMiddleware } from '../../middlewares/validateMiddleware.js';
import {
  createProduct,
  deleteProduct,
  getAdminDashboardSummary,
  getAdminProductById,
  getProductById,
  listAdminProducts,
  listProducts,
  updateProduct,
} from './products.controller.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  productIdParamSchema,
  updateProductSchema,
} from './products.validation.js';

export const productsRouter = Router();

// Admin-only routes registered before `/:productId` to prevent path collisions.
productsRouter.get(
  '/admin/summary',
  authMiddleware,
  roleMiddleware('admin'),
  getAdminDashboardSummary,
);
productsRouter.get(
  '/admin',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ query: listProductsQuerySchema }),
  listAdminProducts,
);
productsRouter.get(
  '/admin/:productId',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ params: productIdParamSchema }),
  getAdminProductById,
);

productsRouter.get('/', validateMiddleware({ query: listProductsQuerySchema }), listProducts);
productsRouter.get(
  '/:productId',
  validateMiddleware({ params: productIdParamSchema }),
  getProductById,
);

productsRouter.post(
  '/',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ body: createProductSchema }),
  createProduct,
);
productsRouter.patch(
  '/:productId',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ params: productIdParamSchema, body: updateProductSchema }),
  updateProduct,
);
productsRouter.delete(
  '/:productId',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ params: productIdParamSchema }),
  deleteProduct,
);
