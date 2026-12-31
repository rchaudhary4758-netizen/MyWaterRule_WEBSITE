import type { PaginatedListResponse, ProductCategory, ProductDto } from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface ListProductsParams {
  page?: number;
  limit?: number;
  category?: ProductCategory | '';
  brand?: string;
  search?: string;
}

function normalizeProductsResponse(
  rawData: ProductDto[] | PaginatedListResponse<ProductDto>,
): PaginatedListResponse<ProductDto> {
  if (Array.isArray(rawData)) {
    return { items: rawData };
  }
  return {
    items: Array.isArray(rawData.items) ? rawData.items : [],
    pagination: rawData.pagination,
  };
}

export async function listProducts(
  params: ListProductsParams = {},
): Promise<PaginatedListResponse<ProductDto>> {
  const data = await apiRequest<ProductDto[] | PaginatedListResponse<ProductDto>>('/products', {
    method: 'GET',
    cache: 'no-store',
    query: {
      page: params.page,
      limit: params.limit,
      category: params.category || undefined,
      brand: params.brand || undefined,
      search: params.search || undefined,
    },
  });

  return normalizeProductsResponse(data);
}

export async function getProductById(productId: string): Promise<ProductDto> {
  const data = await apiRequest<ProductDto | { product: ProductDto }>(
    `/products/${encodeURIComponent(productId)}`,
    {
      method: 'GET',
      cache: 'no-store',
    },
  );

  if (typeof data === 'object' && data !== null && 'product' in data) {
    return data.product;
  }

  return data;
}
