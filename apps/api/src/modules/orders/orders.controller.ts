import type { Request, Response } from 'express';

import type { ValidatedRequestData } from '../../middlewares/validateMiddleware.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ordersService } from './orders.service.js';
import type {
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from './orders.validation.js';

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await ordersService.createOrder(req.user.userId, req.body as CreateOrderInput);
  ApiResponse.success(res, result, 201, 'Order placed successfully');
});

export const listOrders = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await ordersService.listOrders(
    req.user.userId,
    req.user.role,
    validated?.query as ListOrdersQuery,
  );
  ApiResponse.success(res, result);
});

export const getOrderById = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { orderId } = validated?.params as { orderId: string };
  const result = await ordersService.getOrderById(orderId, req.user.userId, req.user.role);
  ApiResponse.success(res, result);
});

export const cancelOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { orderId } = validated?.params as { orderId: string };
  const result = await ordersService.cancelOrder(orderId, req.user.userId, req.user.role);
  ApiResponse.success(res, result, 200, 'Order cancelled and stock restored');
});

export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { orderId } = validated?.params as { orderId: string };
  const result = await ordersService.updateOrderStatus(orderId, req.body as UpdateOrderStatusInput);
  ApiResponse.success(res, result, 200, 'Order status updated successfully');
});
