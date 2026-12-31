import { type HydratedDocument, type Model, Schema, model } from 'mongoose';
import mongoose from 'mongoose';

export const USER_ROLES = ['customer', 'admin', 'plumber'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface IUser {
  fullName: string;
  email: string;
  phoneNumber: string;
  passwordHash: string;
  pinHash?: string;
  avatarUrl?: string;
  businessName?: string;
  bio?: string;
  role: UserRole;
  isActive: boolean;
  isEmailVerified?: boolean;
  isPhoneVerified?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;
export type UserModelType = Model<IUser>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_NUMBER_PATTERN = /^\+91[6-9]\d{9}$/;
const HTTP_URL_PATTERN = /^https?:\/\/.+/i;

function sanitizeUserOutput(_doc: unknown, ret: Record<string, unknown>): Record<string, unknown> {
  delete ret.passwordHash;
  delete ret.pinHash;
  return ret;
}

const userSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: [true, 'fullName is required'],
      trim: true,
      minlength: [2, 'fullName must be at least 2 characters long'],
      maxlength: [120, 'fullName cannot exceed 120 characters'],
    },
    email: {
      type: String,
      required: [true, 'email is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_PATTERN, 'email must be a valid email address'],
    },
    phoneNumber: {
      type: String,
      required: [true, 'phoneNumber is required'],
      trim: true,
      match: [
        PHONE_NUMBER_PATTERN,
        'phoneNumber must be a valid Indian mobile number (+91 followed by 10 digits starting with 6-9)',
      ],
    },
    passwordHash: {
      type: String,
      required: [true, 'passwordHash is required'],
      select: false,
    },
    pinHash: {
      type: String,
      select: false,
    },
    avatarUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'avatarUrl cannot exceed 500 characters'],
      default: '',
      validate: {
        validator: (value: string) => value === '' || HTTP_URL_PATTERN.test(value),
        message: 'avatarUrl must start with http:// or https://',
      },
    },
    businessName: {
      type: String,
      trim: true,
      maxlength: [120, 'businessName cannot exceed 120 characters'],
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [400, 'bio cannot exceed 400 characters'],
      default: '',
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'role must be one of: customer, admin, plumber',
      },
      default: 'customer',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
  },
  {
    collection: 'users',
    timestamps: true,
    toJSON: { transform: sanitizeUserOutput },
    toObject: { transform: sanitizeUserOutput },
  },
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ phoneNumber: 1 }, { unique: true });
userSchema.index({ role: 1, isActive: 1 });

export const UserModel: UserModelType =
  (mongoose.models.User as UserModelType | undefined) ?? model<IUser>('User', userSchema);
