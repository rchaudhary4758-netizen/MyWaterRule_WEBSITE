import type { PaginatedListResponse, PlumberDto } from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface ListPlumbersParams {
  page?: number;
  limit?: number;
  serviceArea?: string;
  specialization?: string;
  isAvailable?: boolean;
}

function normalizePlumbersResponse(
  rawData: PlumberDto[] | PaginatedListResponse<PlumberDto>,
): PaginatedListResponse<PlumberDto> {
  if (Array.isArray(rawData)) {
    return { items: rawData };
  }
  return {
    items: Array.isArray(rawData.items) ? rawData.items : [],
    pagination: rawData.pagination,
  };
}

export async function listPlumbers(
  params: ListPlumbersParams = {},
): Promise<PaginatedListResponse<PlumberDto>> {
  const data = await apiRequest<PlumberDto[] | PaginatedListResponse<PlumberDto>>('/plumbers', {
    method: 'GET',
    cache: 'no-store',
    query: {
      page: params.page,
      limit: params.limit,
      serviceArea: params.serviceArea || undefined,
      specialization: params.specialization || undefined,
      isAvailable: params.isAvailable !== undefined ? String(params.isAvailable) : undefined,
    },
  });

  return normalizePlumbersResponse(data);
}

export async function listMasterPlumbers(
  params: ListPlumbersParams = {},
): Promise<PaginatedListResponse<PlumberDto>> {
  const data = await apiRequest<PlumberDto[] | PaginatedListResponse<PlumberDto>>(
    '/plumbers/masters',
    {
      method: 'GET',
      cache: 'no-store',
      query: {
        page: params.page,
        limit: params.limit,
        serviceArea: params.serviceArea || undefined,
        specialization: params.specialization || undefined,
        isAvailable: params.isAvailable !== undefined ? String(params.isAvailable) : undefined,
      },
    },
  );

  return normalizePlumbersResponse(data);
}
