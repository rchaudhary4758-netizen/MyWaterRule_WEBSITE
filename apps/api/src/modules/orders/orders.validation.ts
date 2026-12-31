import { z } from 'zod';

import {
  addressValidationSchema,
  objectIdSchema,
  paginationQuerySchema,
} from '../../utils/validation.js';
import { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from './orders.model.js';

export const orderIdParamSchema = z.object({
  orderId: objectIdSchema,
});

// Strict item schema prevents clients from injecting `unitPrice`, `productName`, or `subtotal`.
export const orderItemInputSchema = z
  .object({
    productId: objectIdSchema,
    quantity: z.coerce.number().int().min(1).max(1000),
  })
  .strict();

// Strict order schema prevents clients from injecting `totalAmount`, `paymentStatus`, or `orderStatus`.
export const createOrderSchema = z
  .object({
    items: z.array(orderItemInputSchema).min(1, 'Order must contain at least one item'),
    shippingAddress: addressValidationSchema,
    paymentMethod: z.enum(PAYMENT_METHODS),
    checkoutGroupId: z.string().trim().max(100).optional(),
  })
  .strict();

export const updateOrderStatusSchema = z
  .object({
    orderStatus: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one status field must be provided',
  });

export const listOrdersQuerySchema = paginationQuerySchema.extend({
  orderStatus: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  checkoutGroupId: z.string().trim().optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
