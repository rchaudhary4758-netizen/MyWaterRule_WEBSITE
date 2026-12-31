import type {
  BookingDetailDto,
  BookingStatus,
  BookingSummaryDto,
  PaginatedListResponse,
} from '@my-water-rule/shared';

import { PlumberModel } from '../../models/plumber.model.js';
import { UserModel } from '../../models/user.model.js';
import { CACHE_KEYS, cacheService } from '../../services/cache.service.js';
import { emailService } from '../../services/email.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { type BookingDocument, BookingModel } from './bookings.model.js';
import type {
  AssignPlumberInput,
  CreateBookingInput,
  ListBookingsQuery,
  UpdateBookingStatusInput,
} from './bookings.validation.js';

const PLUMBER_ALLOWED_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  assigned: ['confirmed', 'cancelled'],
  confirmed: ['inProgress', 'cancelled'],
  inProgress: ['completed'],
  completed: [],
  cancelled: [],
};

const ADMIN_ALLOWED_TRANSITIONS: Record<BookingStatus, readonly BookingStatus[]> = {
  pending: ['assigned', 'confirmed', 'cancelled'],
  assigned: ['confirmed', 'inProgress', 'cancelled'],
  confirmed: ['inProgress', 'cancelled'],
  inProgress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

function toBookingSummaryDtoForRole(
  booking: BookingDocument,
  viewerRole: string,
  customerName?: string,
  plumberInfo?: { fullName?: string; phoneNumber?: string },
): BookingSummaryDto {
  const base: BookingSummaryDto = {
    id: String(booking._id),
    customerId: String(booking.customerId),
    plumberId: booking.plumberId ? String(booking.plumberId) : null,
    ...(plumberInfo?.fullName ? { plumberName: plumberInfo.fullName } : {}),
    serviceType: booking.serviceType,
    scheduledAt: booking.scheduledAt.toISOString(),
    bookingStatus: booking.bookingStatus,
    checkoutGroupId: booking.checkoutGroupId,
    createdAt: booking.createdAt.toISOString(),
  };

  if (viewerRole === 'plumber') {
    // STRICT PRIVACY: Plumbers must NEVER receive the customer's project price (`serviceCharge`).
    base.plumberPayout = booking.plumberPayout ?? null;
    return base;
  }

  if (viewerRole === 'admin') {
    base.serviceCharge = booking.serviceCharge;
    base.plumberPayout = booking.plumberPayout ?? null;
    base.customerCity = booking.serviceAddress?.city;
    if (customerName) {
      base.customerName = customerName;
    }
    if (plumberInfo?.phoneNumber) {
      base.plumberPhone = plumberInfo.phoneNumber;
    }
    return base;
  }

  // Customer sees the project price (`serviceCharge`) only — not internal plumber payout.
  base.serviceCharge = booking.serviceCharge;
  // Share plumber's phone number ONLY after Admin approves & shares the job.
  if (
    plumberInfo?.phoneNumber &&
    ['assigned', 'confirmed', 'inProgress'].includes(booking.bookingStatus)
  ) {
    base.plumberPhone = plumberInfo.phoneNumber;
  }
  return base;
}

function toBookingDetailDtoForRole(
  booking: BookingDocument,
  viewerRole: string,
  customerName?: string,
  plumberInfo?: { fullName?: string; phoneNumber?: string },
): BookingDetailDto {
  return {
    ...toBookingSummaryDtoForRole(booking, viewerRole, customerName, plumberInfo),
    description: booking.description,
    serviceAddress: {
      recipientName: booking.serviceAddress.recipientName,
      phoneNumber: booking.serviceAddress.phoneNumber,
      streetLine1: booking.serviceAddress.streetLine1,
      streetLine2: booking.serviceAddress.streetLine2 ?? '',
      city: booking.serviceAddress.city,
      state: booking.serviceAddress.state,
      postalCode: booking.serviceAddress.postalCode,
      country: booking.serviceAddress.country,
    },
    updatedAt: booking.updatedAt.toISOString(),
  };
}

async function validateEligiblePlumber(plumberId: string) {
  const plumber = await PlumberModel.findById(plumberId);
  if (!plumber) {
    throw ApiError.notFound('Selected plumber profile not found');
  }
  if (!plumber.isVerified) {
    throw ApiError.badRequest('Selected plumber is not yet verified for bookings');
  }
  if (!plumber.isAvailable) {
    throw ApiError.conflict('Selected plumber is currently unavailable');
  }
  return plumber;
}

export class BookingsService {
  async createBooking(customerId: string, payload: CreateBookingInput): Promise<BookingDetailDto> {
    if (
      !(payload.scheduledAt instanceof Date) ||
      Number.isNaN(payload.scheduledAt.getTime()) ||
      payload.scheduledAt.getTime() <= Date.now()
    ) {
      throw ApiError.badRequest('scheduledAt must be a valid future date and time');
    }

    let assignedPlumberId: string | null = null;
    let serviceCharge = 0;

    if (payload.plumberId) {
      const plumber = await validateEligiblePlumber(payload.plumberId);
      if (String(plumber.userId) === customerId) {
        throw ApiError.forbidden('You cannot book yourself');
      }
      assignedPlumberId = String(plumber._id);
      serviceCharge = plumber.hourlyRate;
    }

    const created = await BookingModel.create({
      customerId,
      plumberId: assignedPlumberId,
      serviceType: payload.serviceType,
      description: payload.description,
      scheduledAt: payload.scheduledAt,
      serviceAddress: payload.serviceAddress,
      serviceCharge,
      plumberPayout: null,
      bookingStatus: 'pending',
      checkoutGroupId: payload.checkoutGroupId,
    });

    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    return toBookingDetailDtoForRole(created, 'customer');
  }

  async listBookings(
    userId: string,
    userRole: string,
    query: ListBookingsQuery,
  ): Promise<PaginatedListResponse<BookingSummaryDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};

    if (userRole === 'plumber') {
      // Never trust a client-supplied plumberId; always resolve from the authenticated user.
      const ownPlumber = await PlumberModel.findOne({ userId }).select('_id');
      if (!ownPlumber) {
        return {
          items: [],
          pagination: { page, limit, totalItems: 0, totalPages: 1 },
        };
      }
      filter.plumberId = ownPlumber._id;
      // Plumbers ONLY receive jobs after Admin has reviewed, approved, and shared them.
      if (query.bookingStatus === 'pending') {
        return {
          items: [],
          pagination: { page, limit, totalItems: 0, totalPages: 1 },
        };
      }
      filter.bookingStatus = query.bookingStatus ?? { $ne: 'pending' };
    } else if (userRole !== 'admin') {
      filter.customerId = userId;
    }

    if (query.bookingStatus && userRole !== 'plumber') {
      filter.bookingStatus = query.bookingStatus;
    }
    if (query.serviceType) {
      filter.serviceType = query.serviceType;
    }
    if (query.checkoutGroupId) {
      filter.checkoutGroupId = query.checkoutGroupId;
    }

    const [bookings, totalItems] = await Promise.all([
      BookingModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      BookingModel.countDocuments(filter),
    ]);

    const customerNameById = new Map<string, string>();
    const plumberInfoById = new Map<string, { fullName?: string; phoneNumber?: string }>();

    if (bookings.length > 0) {
      const lookupTasks: Array<Promise<void>> = [];

      if (userRole === 'admin') {
        const uniqueCustomerIds = Array.from(new Set(bookings.map((b) => String(b.customerId))));
        lookupTasks.push(
          UserModel.find({ _id: { $in: uniqueCustomerIds } })
            .select('fullName')
            .then((customers) => {
              for (const customer of customers) {
                customerNameById.set(String(customer._id), customer.fullName);
              }
            }),
        );
      }

      if (userRole !== 'plumber') {
        const uniquePlumberIds = Array.from(
          new Set(bookings.filter((b) => b.plumberId).map((b) => String(b.plumberId))),
        );
        if (uniquePlumberIds.length > 0) {
          lookupTasks.push(
            PlumberModel.find({ _id: { $in: uniquePlumberIds } })
              .select('userId')
              .then(async (plumbers) => {
                const userIds = Array.from(new Set(plumbers.map((p) => String(p.userId))));
                if (userIds.length === 0) {
                  return;
                }
                const plumberUsers = await UserModel.find({ _id: { $in: userIds } }).select(
                  'fullName phoneNumber',
                );
                const userInfoMap = new Map<string, { fullName?: string; phoneNumber?: string }>(
                  plumberUsers.map((u) => [
                    String(u._id),
                    { fullName: u.fullName, phoneNumber: u.phoneNumber },
                  ]),
                );
                for (const plumber of plumbers) {
                  const info = userInfoMap.get(String(plumber.userId));
                  if (info) {
                    plumberInfoById.set(String(plumber._id), info);
                  }
                }
              }),
          );
        }
      }

      await Promise.all(lookupTasks);
    }

    return {
      items: bookings.map((booking) =>
        toBookingSummaryDtoForRole(
          booking,
          userRole,
          customerNameById.get(String(booking.customerId)),
          booking.plumberId ? plumberInfoById.get(String(booking.plumberId)) : undefined,
        ),
      ),
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async getBookingById(
    bookingId: string,
    userId: string,
    userRole: string,
  ): Promise<BookingDetailDto> {
    const booking = await BookingModel.findById(bookingId);
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    if (userRole === 'plumber') {
      const ownPlumber = await PlumberModel.findOne({ userId }).select('_id');
      if (
        !ownPlumber ||
        String(booking.plumberId) !== String(ownPlumber._id) ||
        booking.bookingStatus === 'pending'
      ) {
        throw ApiError.forbidden('You do not have permission to view this booking');
      }
      return toBookingDetailDtoForRole(booking, 'plumber');
    }

    let plumberInfo: { fullName?: string; phoneNumber?: string } | undefined;
    if (booking.plumberId) {
      const plumber = await PlumberModel.findById(booking.plumberId).select('userId');
      if (plumber) {
        const plumberUser = await UserModel.findById(plumber.userId).select('fullName phoneNumber');
        if (plumberUser) {
          plumberInfo = {
            fullName: plumberUser.fullName,
            phoneNumber: plumberUser.phoneNumber,
          };
        }
      }
    }

    if (userRole === 'admin') {
      const customer = await UserModel.findById(booking.customerId).select('fullName');
      return toBookingDetailDtoForRole(booking, 'admin', customer?.fullName, plumberInfo);
    }

    if (String(booking.customerId) !== userId) {
      throw ApiError.forbidden('You do not have permission to view this booking');
    }

    return toBookingDetailDtoForRole(booking, 'customer', undefined, plumberInfo);
  }

  async assignPlumber(bookingId: string, payload: AssignPlumberInput): Promise<BookingDetailDto> {
    const booking = await BookingModel.findById(bookingId);
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    if (booking.bookingStatus === 'completed' || booking.bookingStatus === 'cancelled') {
      throw ApiError.badRequest(
        `Cannot assign or reassign a plumber to a "${booking.bookingStatus}" booking`,
      );
    }

    const plumber = await validateEligiblePlumber(payload.plumberId);
    const nextStatus: BookingStatus =
      booking.bookingStatus === 'pending' ? 'assigned' : booking.bookingStatus;

    const updateSet: Record<string, unknown> = {
      plumberId: plumber._id,
      bookingStatus: nextStatus,
    };

    if (payload.serviceCharge !== undefined) {
      updateSet.serviceCharge = payload.serviceCharge;
    } else if (!booking.serviceCharge || booking.serviceCharge === 0) {
      updateSet.serviceCharge = plumber.hourlyRate;
    }

    if (payload.plumberPayout !== undefined) {
      updateSet.plumberPayout = payload.plumberPayout;
    }

    const updated = await BookingModel.findByIdAndUpdate(
      bookingId,
      { $set: updateSet },
      { new: true, runValidators: true },
    );

    if (!updated) {
      throw ApiError.notFound('Booking not found');
    }

    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);

    // Fire-and-forget handover notification containing ONLY `plumberPayout` (never `serviceCharge`).
    if (emailService.isEnabled()) {
      void UserModel.findById(plumber.userId)
        .select('email fullName')
        .then((plumberUser) => {
          if (plumberUser?.email) {
            return emailService.sendBookingHandoverEmail(
              plumberUser.email,
              plumberUser.fullName,
              String(updated._id),
              updated.serviceType,
              updated.plumberPayout ?? null,
            );
          }
          return false;
        })
        .catch(() => undefined);
    }

    return toBookingDetailDtoForRole(updated, 'admin');
  }

  async updateBookingStatus(
    bookingId: string,
    userId: string,
    userRole: string,
    payload: UpdateBookingStatusInput,
  ): Promise<BookingDetailDto> {
    const booking = await BookingModel.findById(bookingId);
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }

    if (userRole === 'plumber') {
      const ownPlumber = await PlumberModel.findOne({ userId }).select('_id');
      if (!ownPlumber || String(booking.plumberId) !== String(ownPlumber._id)) {
        throw ApiError.forbidden('You do not have permission to update this booking');
      }

      const allowedNext = PLUMBER_ALLOWED_TRANSITIONS[booking.bookingStatus] ?? [];
      if (!allowedNext.includes(payload.bookingStatus)) {
        throw ApiError.badRequest(
          `Cannot transition booking status from "${booking.bookingStatus}" to "${payload.bookingStatus}"`,
        );
      }
    } else if (userRole === 'admin') {
      const allowedNext = ADMIN_ALLOWED_TRANSITIONS[booking.bookingStatus] ?? [];
      if (!allowedNext.includes(payload.bookingStatus)) {
        throw ApiError.badRequest(
          `Cannot transition booking status from "${booking.bookingStatus}" to "${payload.bookingStatus}"`,
        );
      }
      if (payload.bookingStatus !== 'cancelled' && !booking.plumberId) {
        throw ApiError.badRequest(
          `Assign a verified plumber before changing status to "${payload.bookingStatus}"`,
        );
      }
    } else {
      throw ApiError.forbidden('You do not have permission to update booking status');
    }

    const updated = await BookingModel.findByIdAndUpdate(
      bookingId,
      { $set: { bookingStatus: payload.bookingStatus } },
      { new: true, runValidators: true },
    );

    if (!updated) {
      throw ApiError.notFound('Booking not found');
    }

    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    return toBookingDetailDtoForRole(updated, userRole);
  }
}

export const bookingsService = new BookingsService();
