import type {
  AdminDashboardSummaryDto,
  AuthUserDto,
  BookingSummaryDto,
  OrderSummaryDto,
  PaginatedListResponse,
  PlumberDto,
  ProductCategory,
  ProductDto,
} from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface AdminProductPayload {
  productName: string;
  slug?: string;
  description: string;
  category: ProductCategory;
  brand: string;
  price: number;
  stockQuantity: number;
  images: string[];
  isActive: boolean;
}

export interface ListAdminProductsParams {
  page?: number;
  limit?: number;
  category?: ProductCategory | '';
  search?: string;
  brand?: string;
  isActive?: 'true' | 'false' | '';
}

export async function getAdminDashboardSummary(): Promise<AdminDashboardSummaryDto> {
  return apiRequest<AdminDashboardSummaryDto>('/products/admin/summary', {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function listAdminProducts(
  params: ListAdminProductsParams = {},
): Promise<PaginatedListResponse<ProductDto>> {
  return apiRequest<PaginatedListResponse<ProductDto>>('/products/admin', {
    method: 'GET',
    cache: 'no-store',
    query: {
      page: params.page,
      limit: params.limit,
      category: params.category || undefined,
      search: params.search || undefined,
      brand: params.brand || undefined,
      isActive: params.isActive || undefined,
    },
  });
}

export async function getAdminProductById(productId: string): Promise<ProductDto> {
  return apiRequest<ProductDto>(`/products/admin/${encodeURIComponent(productId)}`, {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function createProduct(payload: AdminProductPayload): Promise<ProductDto> {
  return apiRequest<ProductDto>('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateProduct(
  productId: string,
  payload: Partial<AdminProductPayload>,
): Promise<ProductDto> {
  return apiRequest<ProductDto>(`/products/${encodeURIComponent(productId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function deleteProduct(productId: string): Promise<{ deletedProductId: string }> {
  return apiRequest<{ deletedProductId: string }>(`/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
  });
}

export async function listAdminOrders(): Promise<PaginatedListResponse<OrderSummaryDto>> {
  return apiRequest<PaginatedListResponse<OrderSummaryDto>>('/orders', {
    method: 'GET',
    cache: 'no-store',
    query: { page: 1, limit: 50 },
  });
}

export async function listAdminBookings(): Promise<PaginatedListResponse<BookingSummaryDto>> {
  return apiRequest<PaginatedListResponse<BookingSummaryDto>>('/bookings', {
    method: 'GET',
    cache: 'no-store',
    query: { page: 1, limit: 50 },
  });
}

export async function listAdminUsers(): Promise<PaginatedListResponse<AuthUserDto>> {
  return apiRequest<PaginatedListResponse<AuthUserDto>>('/users', {
    method: 'GET',
    cache: 'no-store',
    query: { page: 1, limit: 50 },
  });
}

export interface AdminCreatePlumberPayload {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  secretPin?: string;
  profileImageUrl?: string;
  experienceYears: number;
  specializations: string[];
  bio?: string;
  serviceAreas: string[];
  hourlyRate: number;
  isAvailable: boolean;
  isVerified: boolean;
  isMaster: boolean;
}

export async function listAdminPlumbers(): Promise<PaginatedListResponse<PlumberDto>> {
  return apiRequest<PaginatedListResponse<PlumberDto>>('/plumbers/admin', {
    method: 'GET',
    cache: 'no-store',
    query: { page: 1, limit: 50 },
  });
}

export async function adminCreatePlumber(payload: AdminCreatePlumberPayload): Promise<PlumberDto> {
  return apiRequest<PlumberDto>('/plumbers/admin', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adminUpdatePlumber(
  plumberId: string,
  payload: Partial<
    Omit<AdminCreatePlumberPayload, 'fullName' | 'email' | 'phoneNumber' | 'password'> & {
      secretPin?: string;
    }
  >,
): Promise<PlumberDto> {
  return apiRequest<PlumberDto>(`/plumbers/admin/${encodeURIComponent(plumberId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
