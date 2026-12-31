import { Router } from 'express';

import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { roleMiddleware } from '../../middlewares/roleMiddleware.js';
import { validateMiddleware } from '../../middlewares/validateMiddleware.js';
import {
  assignPlumber,
  createBooking,
  getBookingById,
  listBookings,
  updateBookingStatus,
} from './bookings.controller.js';
import {
  assignPlumberSchema,
  bookingIdParamSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  updateBookingStatusSchema,
} from './bookings.validation.js';

export const bookingsRouter = Router();

bookingsRouter.use(authMiddleware);

bookingsRouter.post(
  '/',
  roleMiddleware('customer'),
  validateMiddleware({ body: createBookingSchema }),
  createBooking,
);
bookingsRouter.get('/', validateMiddleware({ query: listBookingsQuerySchema }), listBookings);
bookingsRouter.get(
  '/:bookingId',
  validateMiddleware({ params: bookingIdParamSchema }),
  getBookingById,
);
bookingsRouter.patch(
  '/:bookingId/assign',
  roleMiddleware('admin'),
  validateMiddleware({ params: bookingIdParamSchema, body: assignPlumberSchema }),
  assignPlumber,
);
bookingsRouter.patch(
  '/:bookingId/status',
  roleMiddleware('plumber', 'admin'),
  validateMiddleware({ params: bookingIdParamSchema, body: updateBookingStatusSchema }),
  updateBookingStatus,
);
