import type { AuthUserDto, PaginatedListResponse } from '@my-water-rule/shared';

import { ApiError } from '../../utils/ApiError.js';
import { isDuplicateKeyError } from '../../utils/mongoErrors.js';
import { type UserDocument, UserModel } from './users.model.js';
import type { ListUsersQuery, UpdateUserInput } from './users.validation.js';

function toAuthUserDto(user: UserDocument): AuthUserDto {
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    avatarUrl: user.avatarUrl ?? '',
    businessName: user.businessName ?? '',
    bio: user.bio ?? '',
    role: user.role,
    isActive: user.isActive,
    isEmailVerified: Boolean(user.isEmailVerified),
    isPhoneVerified: Boolean(user.isPhoneVerified),
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class UsersService {
  async getProfile(userId: string): Promise<AuthUserDto> {
    const user = await UserModel.findById(userId);
    if (!user || !user.isActive) {
      throw ApiError.notFound('User account not found');
    }

    return toAuthUserDto(user);
  }

  async updateProfile(userId: string, payload: UpdateUserInput): Promise<AuthUserDto> {
    const updates: Record<string, unknown> = {};
    if (payload.fullName !== undefined) {
      updates.fullName = payload.fullName;
    }
    if (payload.phoneNumber !== undefined) {
      updates.phoneNumber = payload.phoneNumber;
    }
    if (payload.avatarUrl !== undefined) {
      updates.avatarUrl = payload.avatarUrl;
    }
    if (payload.businessName !== undefined) {
      updates.businessName = payload.businessName;
    }
    if (payload.bio !== undefined) {
      updates.bio = payload.bio;
    }

    let updated: UserDocument | null;
    try {
      updated = await UserModel.findOneAndUpdate(
        { _id: userId, isActive: true },
        { $set: updates },
        { new: true, runValidators: true },
      );
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict('Phone number is already registered with another account');
      }
      throw error;
    }

    if (!updated) {
      throw ApiError.notFound('User account not found');
    }

    return toAuthUserDto(updated);
  }

  async listUsers(query: ListUsersQuery): Promise<PaginatedListResponse<AuthUserDto>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const filter: Record<string, unknown> = {};
    if (query.role) {
      filter.role = query.role;
    }
    if (query.isActive !== undefined) {
      filter.isActive = query.isActive === 'true';
    }

    const [users, totalItems] = await Promise.all([
      UserModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      UserModel.countDocuments(filter),
    ]);

    return {
      items: users.map((user) => toAuthUserDto(user)),
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.max(1, Math.ceil(totalItems / limit)),
      },
    };
  }

  async getUserById(_userId: string): Promise<never> {
    throw ApiError.notImplemented('Get user by ID workflow is not implemented yet');
  }
}

export const usersService = new UsersService();
