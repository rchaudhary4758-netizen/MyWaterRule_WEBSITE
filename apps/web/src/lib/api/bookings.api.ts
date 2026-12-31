import type {
  AddressDto,
  BookingDetailDto,
  BookingStatus,
  BookingSummaryDto,
  PaginatedListResponse,
} from '@my-water-rule/shared';

import { apiRequest } from './client';

export interface CreateBookingPayload {
  plumberId?: string;
  serviceType: string;
  description: string;
  scheduledAt: string;
  serviceAddress: AddressDto;
  checkoutGroupId?: string;
}

export async function createBooking(payload: CreateBookingPayload): Promise<BookingDetailDto> {
  return apiRequest<BookingDetailDto>('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function listBookings(
  params: {
    bookingStatus?: BookingStatus | '';
    checkoutGroupId?: string;
  } = {},
): Promise<PaginatedListResponse<BookingSummaryDto>> {
  return apiRequest<PaginatedListResponse<BookingSummaryDto>>('/bookings', {
    method: 'GET',
    cache: 'no-store',
    query: {
      page: 1,
      limit: 50,
      bookingStatus: params.bookingStatus || undefined,
      checkoutGroupId: params.checkoutGroupId || undefined,
    },
  });
}

export async function getBookingById(bookingId: string): Promise<BookingDetailDto> {
  return apiRequest<BookingDetailDto>(`/bookings/${encodeURIComponent(bookingId)}`, {
    method: 'GET',
    cache: 'no-store',
  });
}

export async function assignBookingPlumber(
  bookingId: string,
  payload: { plumberId: string; plumberPayout?: number; serviceCharge?: number },
): Promise<BookingDetailDto> {
  return apiRequest<BookingDetailDto>(`/bookings/${encodeURIComponent(bookingId)}/assign`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function updateBookingStatusAdmin(
  bookingId: string,
  bookingStatus: BookingStatus,
): Promise<BookingDetailDto> {
  return apiRequest<BookingDetailDto>(`/bookings/${encodeURIComponent(bookingId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ bookingStatus }),
  });
}
