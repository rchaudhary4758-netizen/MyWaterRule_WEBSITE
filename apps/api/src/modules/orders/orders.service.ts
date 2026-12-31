import type {
  OrderDetailDto,
  OrderStatus,
  OrderSummaryDto,
  PaginatedListResponse,
} from '@my-water-rule/shared';

import { ProductModel } from '../../models/product.model.js';
import { UserModel } from '../../models/user.model.js';
import { CACHE_KEYS, cacheService } from '../../services/cache.service.js';
import { emailService } from '../../services/email.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { type OrderDocument, OrderModel } from './orders.model.js';
import type {
  CreateOrderInput,
  ListOrdersQuery,
  UpdateOrderStatusInput,
} from './orders.validation.js';

const CANCELLABLE_ORDER_STATUSES: readonly OrderStatus[] = ['pending', 'confirmed', 'processing'];

const ORDER_ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function toOrderSummaryDto(order: OrderDocument): OrderSummaryDto {
  return {
    id: String(order._id),
    customerId: String(order.customerId),
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    items: order.items.map((item) => ({
      productId: String(item.productId),
      productName: item.productName,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      subtotal: item.subtotal,
    })),
    totalAmount: order.totalAmount,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    createdAt: order.createdAt.toISOString(),
  };
}

function toOrderDetailDto(order: OrderDocument): OrderDetailDto {
  return {
    ...toOrderSummaryDto(order),
    items: order.items.map((item) => ({
      productId: String(item.productId),
      productName: item.productName,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      subtotal: item.subtotal,
    })),
    shippingAddress: {
      recipientName: order.shippingAddress.recipientName,
      phoneNumber: order.shippingAddress.phoneNumber,
      streetLine1: order.shippingAddress.streetLine1,
      streetLine2: order.shippingAddress.streetLine2 ?? '',
      city: order.shippingAddress.city,
      state: order.shippingAddress.state,
      postalCode: order.shippingAddress.postalCode,
      country: order.shippingAddress.country,
    },
    checkoutGroupId: order.checkoutGroupId,
    updatedAt: order.updatedAt.toISOString(),
  };
}

function mergeOrderItems(
  items: CreateOrderInput['items'],
): Array<{ productId: string; quantity: number }> {
  const quantityByProductId = new Map<string, number>();
  for (const item of items) {
    const current = quantityByProductId.get(item.productId) ?? 0;
    quantityByProductId.set(item.productId, current + item.quantity);
  }
  return Array.from(quantityByProductId.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
}

async function restoreStockForItems(
  items: Array<{ productId: string | object; quantity: number }>,
): Promise<void> {
  for (const item of items) {
    await ProductModel.findByIdAndUpdate(item.productId, {
      $inc: { stockQuantity: item.quantity },
    });
  }
}

export class OrdersService {
  async createOrder(customerId: string, payload: CreateOrderInput): Promise<OrderDetailDto> {
    // Phase 1 supports Cash on Delivery only; never fake unverified online payment confirmation.
    if (payload.paymentMethod !== 'cashOnDelivery') {
      throw ApiError.badRequest(
        'Only cashOnDelivery is available in Phase 1. Online payments require verified provider integration.',
      );
    }

    const mergedItems = mergeOrderItems(payload.items);
    const deductedItems: Array<{
      productId: string;
      productName: string;
      unitPrice: number;
      quantity: number;
      subtotal: number;
    }> = [];

    try {
      for (const requested of mergedItems) {
        const existingProduct = await ProductModel.findById(requested.productId);
        if (!existingProduct) {
          throw ApiError.notFound(`Product not found: ${requested.productId}`);
        }
        if (!existingProduct.isActive) {
          throw ApiError.badRequest(
            `Product "${existingProduct.productName}" is currently unavailable for purchase`,
          );
        }

        // Atomic conditional decrement prevents race-condition overselling.
        const updatedProduct = await ProductModel.findOneAndUpdate(
          {
            _id: requested.productId,
            isActive: true,
            stockQuantity: { $gte: requested.quantity },
          },
          { $inc: { stockQuantity: -requested.quantity } },
          { new: true },
        );

        if (!updatedProduct) {
          throw ApiError.conflict(
            `Insufficient stock for "${existingProduct.productName}". Available: ${existingProduct.stockQuantity}`,
          );
        }

        const unitPrice = roundCurrency(updatedProduct.price);
        const subtotal = roundCurrency(unitPrice * requested.quantity);

        deductedItems.push({
          productId: String(updatedProduct._id),
          productName: updatedProduct.productName,
          unitPrice,
          quantity: requested.quantity,
          subtotal,
        });
      }

      const totalAmount = roundCurrency(
        deductedItems.reduce((sum, item) => sum + item.subtotal, 0),
      );

      const createdOrder = await OrderModel.create({
        customerId,
        items: deductedItems,
        totalAmount,
        shippingAddress: payload.shippingAddress,
        paymentMethod: 'cashOnDelivery',
        paymentStatus: 'pending',
        orderStatus: 'pending',
        checkoutGroupId: payload.checkoutGroupId,
      });

      cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PRODUCTS_PREFIX);
      cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);

      // Fire-and-forget order confirmation email when SMTP is enabled.
      if (emailService.isEnabled()) {
        void UserModel.findById(customerId)
          .select('email')
          .then((customer) => {
            if (customer?.email) {
              return emailService.sendOrderPlacedEmail(
                customer.email,
                String(createdOrder._id),
                totalAmount,
              );
            }
            return false;
          })
          .catch(() => undefined);
      }

      return toOrderDetailDto(createdOrder);
    } catch (error) {
      // Compensating rollback restores all stock decremented before the failure.
      if (deductedItems.length > 0) {
        await restoreStockForItems(deductedItems).catch((rollbackError) => {
          console.error('Failed to rollback deducted stock:', rollbackError);
        });
      }
      throw error;
    }
  }

  async listOrders(
    userId: string,
    userRole: string,
    query: ListOrdersQuery,
  ): Promise<PaginatedListResponse<OrderSummaryDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (userRole !== 'admin') {
      filter.customerId = userId;
    }
    if (query.orderStatus) {
      filter.orderStatus = query.orderStatus;
    }
    if (query.paymentStatus) {
      filter.paymentStatus = query.paymentStatus;
    }
    if (query.checkoutGroupId) {
      filter.checkoutGroupId = query.checkoutGroupId;
    }

    const [orders, totalItems] = await Promise.all([
      OrderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      OrderModel.countDocuments(filter),
    ]);

    return {
      items: orders.map((order) => toOrderSummaryDto(order)),
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async getOrderById(orderId: string, userId: string, userRole: string): Promise<OrderDetailDto> {
    const order = await OrderModel.findById(orderId);
    if (!order) {
      throw ApiError.notFound('Order not found');
    }

    if (userRole !== 'admin' && String(order.customerId) !== userId) {
      throw ApiError.forbidden('You do not have permission to view this order');
    }

    return toOrderDetailDto(order);
  }

  async cancelOrder(orderId: string, userId: string, userRole: string): Promise<OrderDetailDto> {
    const existing = await OrderModel.findById(orderId);
    if (!existing) {
      throw ApiError.notFound('Order not found');
    }

    if (userRole !== 'admin' && String(existing.customerId) !== userId) {
      throw ApiError.forbidden('You do not have permission to cancel this order');
    }

    if (!CANCELLABLE_ORDER_STATUSES.includes(existing.orderStatus)) {
      throw ApiError.badRequest(`Orders in "${existing.orderStatus}" status cannot be cancelled`);
    }

    // Conditional update guarantees only one concurrent request transitions to cancelled & restores stock.
    const cancelled = await OrderModel.findOneAndUpdate(
      { _id: orderId, orderStatus: { $in: CANCELLABLE_ORDER_STATUSES } },
      { $set: { orderStatus: 'cancelled' } },
      { new: true },
    );

    if (!cancelled) {
      throw ApiError.conflict('Order could not be cancelled because its status already changed');
    }

    await restoreStockForItems(cancelled.items);
    cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PRODUCTS_PREFIX);
    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);

    if (emailService.isEnabled()) {
      void UserModel.findById(cancelled.customerId)
        .select('email')
        .then((customer) => {
          if (customer?.email) {
            return emailService.sendOrderCancelledEmail(customer.email, String(cancelled._id));
          }
          return false;
        })
        .catch(() => undefined);
    }

    return toOrderDetailDto(cancelled);
  }

  async updateOrderStatus(
    orderId: string,
    payload: UpdateOrderStatusInput,
  ): Promise<OrderDetailDto> {
    const existing = await OrderModel.findById(orderId);
    if (!existing) {
      throw ApiError.notFound('Order not found');
    }

    if (payload.orderStatus && payload.orderStatus !== existing.orderStatus) {
      const allowedNext = ORDER_ALLOWED_TRANSITIONS[existing.orderStatus] ?? [];
      if (!allowedNext.includes(payload.orderStatus)) {
        throw ApiError.badRequest(
          `Cannot transition order status from "${existing.orderStatus}" to "${payload.orderStatus}"`,
        );
      }

      if (payload.orderStatus === 'cancelled') {
        const updateSet: Record<string, unknown> = { orderStatus: 'cancelled' };
        if (payload.paymentStatus) {
          updateSet.paymentStatus = payload.paymentStatus;
        }

        const cancelled = await OrderModel.findOneAndUpdate(
          { _id: orderId, orderStatus: { $in: CANCELLABLE_ORDER_STATUSES } },
          { $set: updateSet },
          { new: true },
        );

        if (!cancelled) {
          throw ApiError.conflict('Order status already changed; cancellation aborted');
        }

        await restoreStockForItems(cancelled.items);
        cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PRODUCTS_PREFIX);
        cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
        return toOrderDetailDto(cancelled);
      }
    }

    const updated = await OrderModel.findByIdAndUpdate(
      orderId,
      { $set: payload },
      { new: true, runValidators: true },
    );

    if (!updated) {
      throw ApiError.notFound('Order not found');
    }

    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    return toOrderDetailDto(updated);
  }
}

export const ordersService = new OrdersService();
