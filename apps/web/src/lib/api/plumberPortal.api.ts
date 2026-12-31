import type {
  BookingDetailDto,
  BookingStatus,
  BookingSummaryDto,
  PaginatedListResponse,
  PlumberDashboardDto,
  PlumberDto,
} from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface PlumberProfilePayload {
  profileImageUrl?: string;
  experienceYears: number;
  specializations: string[];
  bio: string;
  serviceAreas: string[];
  isAvailable: boolean;
}

export async function getPlumberDashboard(): Promise<PlumberDashboardDto> {
  return apiRequest<PlumberDashboardDto>('/plumbers/me/dashboard', {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function getMyPlumberProfile(): Promise<PlumberDto> {
  return apiRequest<PlumberDto>('/plumbers/me', {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function createMyPlumberProfile(payload: PlumberProfilePayload): Promise<PlumberDto> {
  return apiRequest<PlumberDto>('/plumbers/me', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateMyPlumberProfile(
  payload: Partial<PlumberProfilePayload>,
): Promise<PlumberDto> {
  return apiRequest<PlumberDto>('/plumbers/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function listMyBookings(
  bookingStatus?: BookingStatus | '',
): Promise<PaginatedListResponse<BookingSummaryDto>> {
  return apiRequest<PaginatedListResponse<BookingSummaryDto>>('/bookings', {
    method: 'GET',
    cache: 'no-store',
    query: {
      page: 1,
      limit: 50,
      bookingStatus: bookingStatus || undefined,
    },
  });
}

export async function getMyBookingById(bookingId: string): Promise<BookingDetailDto> {
  return apiRequest<BookingDetailDto>(`/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function updateMyBookingStatus(
  bookingId: string,
  bookingStatus: BookingStatus,
): Promise<BookingDetailDto> {
  return apiRequest<BookingDetailDto>(`/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ bookingStatus }),
  });
}
