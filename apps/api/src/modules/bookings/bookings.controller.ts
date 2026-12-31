import type { Request, Response } from 'express';

import type { ValidatedRequestData } from '../../middlewares/validateMiddleware.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { bookingsService } from './bookings.service.js';
import type {
  AssignPlumberInput,
  CreateBookingInput,
  ListBookingsQuery,
  UpdateBookingStatusInput,
} from './bookings.validation.js';

export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await bookingsService.createBooking(
    req.user.userId,
    req.body as CreateBookingInput,
  );
  ApiResponse.success(res, result, 201, 'Booking created successfully');
});

export const listBookings = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await bookingsService.listBookings(
    req.user.userId,
    req.user.role,
    validated?.query as ListBookingsQuery,
  );
  ApiResponse.success(res, result);
});

export const getBookingById = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { bookingId } = validated?.params as { bookingId: string };
  const result = await bookingsService.getBookingById(bookingId, req.user.userId, req.user.role);
  ApiResponse.success(res, result);
});

export const assignPlumber = asyncHandler(async (req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { bookingId } = validated?.params as { bookingId: string };
  const result = await bookingsService.assignPlumber(bookingId, req.body as AssignPlumberInput);
  ApiResponse.success(res, result, 200, 'Plumber assigned successfully');
});

export const updateBookingStatus = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { bookingId } = validated?.params as { bookingId: string };
  const result = await bookingsService.updateBookingStatus(
    bookingId,
    req.user.userId,
    req.user.role,
    req.body as UpdateBookingStatusInput,
  );
  ApiResponse.success(res, result, 200, 'Booking status updated successfully');
});
