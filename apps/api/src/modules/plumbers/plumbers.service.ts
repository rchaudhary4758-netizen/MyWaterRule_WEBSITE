import type { PaginatedListResponse, PlumberDashboardDto, PlumberDto } from '@my-water-rule/shared';

import { BookingModel } from '../../models/booking.model.js';
import { UserModel } from '../../models/user.model.js';
import { CACHE_KEYS, cacheService } from '../../services/cache.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { isDuplicateKeyError } from '../../utils/mongoErrors.js';
import { hashPassword } from '../../utils/password.js';
import { type PlumberDocument, PlumberModel } from './plumbers.model.js';
import type {
  AdminCreatePlumberInput,
  AdminUpdatePlumberInput,
  CreatePlumberInput,
  ListPlumbersQuery,
  UpdatePlumberInput,
} from './plumbers.validation.js';

function escapeRegex(rawValue: string): string {
  return rawValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function toPlumberDto(plumber: PlumberDocument, fullName = 'Plumber'): PlumberDto {
  return {
    id: String(plumber._id),
    userId: String(plumber.userId),
    fullName,
    profileImageUrl: plumber.profileImageUrl || undefined,
    experienceYears: plumber.experienceYears,
    specializations: plumber.specializations,
    bio: plumber.bio,
    serviceAreas: plumber.serviceAreas,
    hourlyRate: plumber.hourlyRate,
    averageRating: plumber.averageRating,
    totalReviews: plumber.totalReviews,
    isAvailable: plumber.isAvailable,
    isVerified: plumber.isVerified,
    isMaster: Boolean(plumber.isMaster),
  };
}

export class PlumbersService {
  async listPlumbers(
    query: ListPlumbersQuery,
    options: { mastersOnly?: boolean; includeAll?: boolean } = {},
  ): Promise<PaginatedListResponse<PlumberDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    const cacheKey =
      !options.includeAll && !options.mastersOnly
        ? `${CACHE_KEYS.PUBLIC_PLUMBERS_PREFIX}${JSON.stringify({
            page,
            limit,
            serviceArea: query.serviceArea ?? '',
            specialization: query.specialization ?? '',
            isAvailable: query.isAvailable ?? '',
          })}`
        : null;

    if (!options.includeAll) {
      filter.isVerified = true;
      filter.isMaster = options.mastersOnly ? true : { $ne: true };
    }
    if (query.serviceArea) {
      filter.serviceAreas = { $regex: escapeRegex(query.serviceArea), $options: 'i' };
    }
    if (query.specialization) {
      filter.specializations = { $regex: escapeRegex(query.specialization), $options: 'i' };
    }
    if (query.isAvailable !== undefined) {
      filter.isAvailable = query.isAvailable === 'true';
    }

    const loadPlumbers = async (): Promise<PaginatedListResponse<PlumberDto>> => {
      const [plumbers, totalItems] = await Promise.all([
        PlumberModel.find(filter)
          .sort({ averageRating: -1, createdAt: -1 })
          .skip(skip)
          .limit(limit),
        PlumberModel.countDocuments(filter),
      ]);

      const userIds = plumbers.map((plumber) => plumber.userId);
      const users =
        userIds.length > 0
          ? await UserModel.find({ _id: { $in: userIds } }).select('fullName')
          : [];
      const nameByUserId = new Map<string, string>(
        users.map((user) => [String(user._id), user.fullName]),
      );

      return {
        items: plumbers.map((plumber) =>
          toPlumberDto(plumber, nameByUserId.get(String(plumber.userId)) ?? 'Plumber'),
        ),
        pagination: {
          page,
          limit,
          totalItems,
          totalPages: Math.max(1, Math.ceil(totalItems / limit)),
        },
      };
    };

    if (cacheKey) {
      // Cache public verified plumbers for 5 min with stampede coalescing.
      return cacheService.getOrSet(cacheKey, 300, loadPlumbers);
    }

    return loadPlumbers();
  }

  async getPlumberById(
    plumberId: string,
    options: { includeMasters?: boolean } = {},
  ): Promise<PlumberDto> {
    const plumber = await PlumberModel.findById(plumberId);
    if (!plumber || !plumber.isVerified || (!options.includeMasters && plumber.isMaster)) {
      throw ApiError.notFound('Plumber profile not found');
    }

    const user = await UserModel.findById(plumber.userId).select('fullName');
    return toPlumberDto(plumber, user?.fullName ?? 'Plumber');
  }

  async getOwnProfile(userId: string): Promise<PlumberDto> {
    const plumber = await PlumberModel.findOne({ userId });
    if (!plumber) {
      throw ApiError.notFound('Plumber profile has not been created yet');
    }

    const user = await UserModel.findById(userId).select('fullName');
    return toPlumberDto(plumber, user?.fullName ?? 'Plumber');
  }

  async getOwnDashboard(userId: string): Promise<PlumberDashboardDto> {
    const [plumber, user] = await Promise.all([
      PlumberModel.findOne({ userId }),
      UserModel.findById(userId).select('fullName'),
    ]);

    if (!plumber) {
      return {
        profile: null,
        pendingBookings: 0,
        activeBookings: 0,
        completedServices: 0,
        totalBookings: 0,
        recentBookings: [],
      };
    }

    const plumberObjectId = plumber._id;
    const [pendingBookings, activeBookings, completedServices, totalBookings, recentBookings] =
      await Promise.all([
        // Only jobs approved & shared by Admin (`assigned`) wait for plumber approval.
        BookingModel.countDocuments({ plumberId: plumberObjectId, bookingStatus: 'assigned' }),
        BookingModel.countDocuments({
          plumberId: plumberObjectId,
          bookingStatus: { $in: ['confirmed', 'inProgress'] },
        }),
        BookingModel.countDocuments({ plumberId: plumberObjectId, bookingStatus: 'completed' }),
        BookingModel.countDocuments({
          plumberId: plumberObjectId,
          bookingStatus: { $ne: 'pending' },
        }),
        BookingModel.find({ plumberId: plumberObjectId, bookingStatus: { $ne: 'pending' } })
          .sort({ scheduledAt: 1 })
          .limit(5),
      ]);

    return {
      profile: toPlumberDto(plumber, user?.fullName ?? 'Plumber'),
      pendingBookings,
      activeBookings,
      completedServices,
      totalBookings,
      recentBookings: recentBookings.map((booking) => ({
        id: String(booking._id),
        customerId: String(booking.customerId),
        plumberId: booking.plumberId ? String(booking.plumberId) : null,
        serviceType: booking.serviceType,
        scheduledAt: booking.scheduledAt.toISOString(),
        // STRICT PRIVACY: omit customer `serviceCharge` from plumber dashboard.
        plumberPayout: booking.plumberPayout ?? null,
        bookingStatus: booking.bookingStatus,
        createdAt: booking.createdAt.toISOString(),
      })),
    };
  }

  async createOwnProfile(userId: string, payload: CreatePlumberInput): Promise<PlumberDto> {
    const existing = await PlumberModel.findOne({ userId }).select('_id');
    if (existing) {
      throw ApiError.conflict('Plumber profile already exists for this user');
    }

    try {
      const created = await PlumberModel.create({
        userId,
        profileImageUrl: payload.profileImageUrl ?? '',
        experienceYears: payload.experienceYears,
        specializations: payload.specializations ?? [],
        bio: payload.bio ?? '',
        serviceAreas: payload.serviceAreas ?? [],
        // Only Admin can assign or change `hourlyRate`.
        hourlyRate: 0,
        isAvailable: payload.isAvailable ?? true,
        isVerified: false,
        isMaster: false,
      });

      cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PLUMBERS_PREFIX);
      cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
      const user = await UserModel.findById(userId).select('fullName');
      return toPlumberDto(created, user?.fullName ?? 'Plumber');
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict('Plumber profile already exists for this user');
      }
      throw error;
    }
  }

  async updateOwnProfile(userId: string, payload: UpdatePlumberInput): Promise<PlumberDto> {
    const updated = await PlumberModel.findOneAndUpdate(
      { userId },
      { $set: payload },
      { new: true, runValidators: true },
    );

    if (!updated) {
      throw ApiError.notFound('Plumber profile has not been created yet');
    }

    cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PLUMBERS_PREFIX);
    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    const user = await UserModel.findById(userId).select('fullName');
    return toPlumberDto(updated, user?.fullName ?? 'Plumber');
  }

  async updatePlumberProfileById(
    plumberId: string,
    actorUserId: string,
    actorRole: string,
    payload: UpdatePlumberInput,
  ): Promise<PlumberDto> {
    const plumber = await PlumberModel.findById(plumberId);
    if (!plumber || !plumber.isVerified) {
      throw ApiError.notFound('Plumber profile not found');
    }

    // Strict ownership check: plumbers can only edit their own profile.
    if (actorRole !== 'admin' && String(plumber.userId) !== actorUserId) {
      throw ApiError.forbidden('You can only update your own plumber profile');
    }

    const updated = await PlumberModel.findByIdAndUpdate(
      plumberId,
      { $set: payload },
      { new: true, runValidators: true },
    );
    if (!updated) {
      throw ApiError.notFound('Plumber profile not found');
    }

    cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PLUMBERS_PREFIX);
    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    const user = await UserModel.findById(updated.userId).select('fullName');
    return toPlumberDto(updated, user?.fullName ?? 'Plumber');
  }

  async adminCreatePlumber(payload: AdminCreatePlumberInput): Promise<PlumberDto> {
    const existingUser = await UserModel.findOne({
      $or: [{ email: payload.email }, { phoneNumber: payload.phoneNumber }],
    }).select('_id email');

    if (existingUser) {
      const conflictField = existingUser.email === payload.email ? 'Email address' : 'Phone number';
      throw ApiError.conflict(`${conflictField} is already registered`);
    }

    const [passwordHash, pinHash] = await Promise.all([
      hashPassword(payload.password),
      payload.secretPin ? hashPassword(payload.secretPin) : Promise.resolve(undefined),
    ]);

    let userId: unknown;
    try {
      const createdUser = await UserModel.create({
        fullName: payload.fullName,
        email: payload.email,
        phoneNumber: payload.phoneNumber,
        passwordHash,
        ...(pinHash ? { pinHash } : {}),
        role: 'plumber',
        isActive: true,
      });
      userId = createdUser._id;

      const createdProfile = await PlumberModel.create({
        userId,
        profileImageUrl: payload.profileImageUrl ?? '',
        experienceYears: payload.experienceYears,
        specializations: payload.specializations ?? [],
        bio: payload.bio ?? '',
        serviceAreas: payload.serviceAreas ?? [],
        hourlyRate: payload.hourlyRate,
        isAvailable: payload.isAvailable ?? true,
        isVerified: payload.isVerified ?? true,
        isMaster: payload.isMaster ?? false,
      });

      cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PLUMBERS_PREFIX);
      cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
      return toPlumberDto(createdProfile, payload.fullName);
    } catch (error) {
      if (userId) {
        await UserModel.findByIdAndDelete(userId).catch(() => undefined);
      }
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict('Email address or phone number is already registered');
      }
      throw error;
    }
  }

  async adminUpdatePlumber(
    plumberId: string,
    payload: AdminUpdatePlumberInput,
  ): Promise<PlumberDto> {
    const { secretPin, ...profileUpdates } = payload;

    let updated: PlumberDocument | null;
    if (Object.keys(profileUpdates).length > 0) {
      updated = await PlumberModel.findByIdAndUpdate(
        plumberId,
        { $set: profileUpdates },
        { new: true, runValidators: true },
      );
    } else {
      updated = await PlumberModel.findById(plumberId);
    }

    if (!updated) {
      throw ApiError.notFound('Plumber profile not found');
    }

    if (secretPin) {
      const pinHash = await hashPassword(secretPin);
      await UserModel.findByIdAndUpdate(updated.userId, { $set: { pinHash } });
    }

    cacheService.deleteByPrefix(CACHE_KEYS.PUBLIC_PLUMBERS_PREFIX);
    cacheService.delete(CACHE_KEYS.ADMIN_DASHBOARD_SUMMARY);
    const user = await UserModel.findById(updated.userId).select('fullName');
    return toPlumberDto(updated, user?.fullName ?? 'Plumber');
  }
}

export const plumbersService = new PlumbersService();
