import { emailService } from '../../services/email.service.js';
import { ApiError } from '../../utils/ApiError.js';
import { signAccessToken } from '../../utils/jwt.js';
import { isDuplicateKeyError } from '../../utils/mongoErrors.js';
import { hashPassword, verifyPassword } from '../../utils/password.js';
import { type UserDocument, UserModel, type UserRole } from './auth.model.js';
import type { LoginInput, PlumberLoginInput, SignupInput } from './auth.validation.js';

export interface SafeUserDto {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  avatarUrl: string;
  businessName: string;
  bio: string;
  role: UserRole;
  isActive: boolean;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthSessionResult {
  user: SafeUserDto;
  accessToken: string;
}

function toSafeUserDto(user: UserDocument): SafeUserDto {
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
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export class AuthService {
  async signup(payload: SignupInput): Promise<AuthSessionResult> {
    const existingUser = await UserModel.findOne({
      $or: [{ email: payload.email }, { phoneNumber: payload.phoneNumber }],
    }).select('_id email phoneNumber');

    if (existingUser) {
      const conflictField = existingUser.email === payload.email ? 'Email address' : 'Phone number';
      throw ApiError.conflict(`${conflictField} is already registered`);
    }

    const passwordHash = await hashPassword(payload.password);

    let createdUser: UserDocument;
    try {
      // Public signup is unconditionally restricted to the `customer` role.
      createdUser = await UserModel.create({
        fullName: payload.fullName,
        email: payload.email,
        phoneNumber: payload.phoneNumber,
        passwordHash,
        role: 'customer',
        isActive: true,
      });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw ApiError.conflict('Email address or phone number is already registered');
      }
      throw error;
    }

    const accessToken = signAccessToken({
      userId: String(createdUser._id),
      role: createdUser.role,
    });

    // Fire-and-forget welcome email without blocking signup on SMTP issues.
    void emailService.sendWelcomeEmail(createdUser.email, createdUser.fullName);

    return {
      user: toSafeUserDto(createdUser),
      accessToken,
    };
  }

  async login(payload: LoginInput): Promise<AuthSessionResult> {
    const user = await UserModel.findOne({ email: payload.email }).select('+passwordHash');

    const isPasswordValid = await verifyPassword(payload.password, user?.passwordHash);
    if (!user || !isPasswordValid) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('Account is deactivated');
    }

    const accessToken = signAccessToken({
      userId: String(user._id),
      role: user.role,
    });

    // Fire-and-forget login alert email.
    void emailService.sendLoginAlertEmail(user.email, user.fullName);

    return {
      user: toSafeUserDto(user),
      accessToken,
    };
  }

  async plumberLogin(payload: PlumberLoginInput): Promise<AuthSessionResult> {
    const user = await UserModel.findOne({ phoneNumber: payload.phoneNumber }).select('+pinHash');

    // Always run bcrypt verification to equalize timing and prevent phone enumeration.
    const isPinValid = await verifyPassword(payload.secretPin, user?.pinHash);
    console.log(isPinValid);

    if (!user || !user.pinHash || user.role !== 'plumber' || !isPinValid) {
      throw ApiError.unauthorized('Invalid phone number or secret PIN');
    }

    if (!user.isActive) {
      throw ApiError.forbidden('Account is deactivated');
    }

    const accessToken = signAccessToken({
      userId: String(user._id),
      role: user.role,
    });

    void emailService.sendLoginAlertEmail(user.email, user.fullName);

    return {
      user: toSafeUserDto(user),
      accessToken,
    };
  }

  async getCurrentUser(userId: string): Promise<SafeUserDto> {
    const user = await UserModel.findById(userId);
    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Authenticated user session is no longer valid');
    }

    return toSafeUserDto(user);
  }
}

export const authService = new AuthService();
