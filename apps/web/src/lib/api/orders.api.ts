import type {
  AddressDto,
  OrderDetailDto,
  OrderStatus,
  OrderSummaryDto,
  PaginatedListResponse,
  PaymentMethod,
  PaymentStatus,
} from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface CreateOrderPayload {
  items: Array<{ productId: string; quantity: number }>;
  shippingAddress: AddressDto;
  paymentMethod: PaymentMethod;
  checkoutGroupId?: string;
}

export async function createOrder(payload: CreateOrderPayload): Promise<OrderDetailDto> {
  return apiRequest<OrderDetailDto>('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listOrders(): Promise<PaginatedListResponse<OrderSummaryDto>> {
  return apiRequest<PaginatedListResponse<OrderSummaryDto>>('/orders', {
    method: 'GET',
    cache: 'no-store',
    query: { page: 1, limit: 50 },
  });
}

export async function getOrderById(orderId: string): Promise<OrderDetailDto> {
  return apiRequest<OrderDetailDto>(`/orders/${encodeURIComponent(orderId)}`, {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function cancelOrder(orderId: string): Promise<OrderDetailDto> {
  return apiRequest<OrderDetailDto>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
  });
}

export async function updateOrderStatus(
  orderId: string,
  payload: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus },
): Promise<OrderDetailDto> {
  return apiRequest<OrderDetailDto>(`/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
