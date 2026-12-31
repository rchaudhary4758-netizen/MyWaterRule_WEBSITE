import { z } from 'zod';

import {
  addressValidationSchema,
  objectIdSchema,
  paginationQuerySchema,
} from '../../utils/validation.js';
import { BOOKING_STATUSES, SERVICE_TYPES } from './bookings.model.js';

export const bookingIdParamSchema = z.object({
  bookingId: objectIdSchema,
});

// Strict schema omits `serviceCharge`, `bookingStatus`, and `customerId`.
// `plumberId` is optional so customers can either select a plumber or request admin assignment.
export const createBookingSchema = z
  .object({
    plumberId: objectIdSchema.optional(),
    serviceType: z.enum(SERVICE_TYPES),
    description: z.string().trim().min(5).max(2000),
    scheduledAt: z.coerce.date(),
    serviceAddress: addressValidationSchema,
    checkoutGroupId: z.string().trim().min(3).max(100).optional(),
  })
  .strict();

export const assignPlumberSchema = z
  .object({
    plumberId: objectIdSchema,
    plumberPayout: z.coerce.number().min(0).optional(),
    serviceCharge: z.coerce.number().min(0).optional(),
  })
  .strict();

export const updateBookingStatusSchema = z
  .object({
    bookingStatus: z.enum(BOOKING_STATUSES),
  })
  .strict();

export const listBookingsQuerySchema = paginationQuerySchema.extend({
  bookingStatus: z.enum(BOOKING_STATUSES).optional(),
  serviceType: z.enum(SERVICE_TYPES).optional(),
  checkoutGroupId: z.string().trim().optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type AssignPlumberInput = z.infer<typeof assignPlumberSchema>;
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
