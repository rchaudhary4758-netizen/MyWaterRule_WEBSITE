import { Router } from 'express';

import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { roleMiddleware } from '../../middlewares/roleMiddleware.js';
import { validateMiddleware } from '../../middlewares/validateMiddleware.js';
import {
  cancelOrder,
  createOrder,
  getOrderById,
  listOrders,
  updateOrderStatus,
} from './orders.controller.js';
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from './orders.validation.js';

export const ordersRouter = Router();

ordersRouter.use(authMiddleware);

ordersRouter.post(
  '/',
  roleMiddleware('customer'),
  validateMiddleware({ body: createOrderSchema }),
  createOrder,
);
ordersRouter.get('/', validateMiddleware({ query: listOrdersQuerySchema }), listOrders);
ordersRouter.get('/:orderId', validateMiddleware({ params: orderIdParamSchema }), getOrderById);
ordersRouter.post(
  '/:orderId/cancel',
  validateMiddleware({ params: orderIdParamSchema }),
  cancelOrder,
);
ordersRouter.patch(
  '/:orderId/status',
  roleMiddleware('admin'),
  validateMiddleware({ params: orderIdParamSchema, body: updateOrderStatusSchema }),
  updateOrderStatus,
);
