import mongoose, { type HydratedDocument, type Model, Schema, type Types, model } from 'mongoose';

import { type IAddress, addressSchema } from './order.model.js';

export const SERVICE_TYPES = [
  'leakRepair',
  'pipeInstallation',
  'drainCleaning',
  'faucetRepair',
  'waterHeaterService',
  'bathroomFitting',
  'emergencyRepair',
  'inspection',
  'other',
] as const;
export type ServiceType = (typeof SERVICE_TYPES)[number];

export const BOOKING_STATUSES = [
  'pending',
  'confirmed',
  'assigned',
  'inProgress',
  'completed',
  'cancelled',
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface IBooking {
  customerId: Types.ObjectId;
  plumberId?: Types.ObjectId | null;
  serviceType: ServiceType;
  description: string;
  scheduledAt: Date;
  serviceAddress: IAddress;
  serviceCharge: number;
  plumberPayout?: number | null;
  bookingStatus: BookingStatus;
  checkoutGroupId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type BookingDocument = HydratedDocument<IBooking>;
export type BookingModelType = Model<IBooking>;

const bookingSchema = new Schema<IBooking>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'customerId is required'],
    },
    plumberId: {
      type: Schema.Types.ObjectId,
      ref: 'Plumber',
      default: null,
    },
    serviceType: {
      type: String,
      required: [true, 'serviceType is required'],
      trim: true,
      enum: {
        values: SERVICE_TYPES,
        message: `serviceType must be one of: ${SERVICE_TYPES.join(', ')}`,
      },
    },
    description: {
      type: String,
      required: [true, 'description is required'],
      trim: true,
      maxlength: [2000, 'description cannot exceed 2000 characters'],
    },
    scheduledAt: {
      type: Date,
      required: [true, 'scheduledAt is required'],
    },
    serviceAddress: {
      type: addressSchema,
      required: [true, 'serviceAddress is required'],
    },
    serviceCharge: {
      type: Number,
      required: [true, 'serviceCharge is required'],
      min: [0, 'serviceCharge cannot be negative'],
    },
    plumberPayout: {
      type: Number,
      default: null,
      min: [0, 'plumberPayout cannot be negative'],
    },
    bookingStatus: {
      type: String,
      required: true,
      default: 'pending',
      enum: {
        values: BOOKING_STATUSES,
        message: `bookingStatus must be one of: ${BOOKING_STATUSES.join(', ')}`,
      },
    },
    checkoutGroupId: {
      type: String,
      trim: true,
      maxlength: [100, 'checkoutGroupId cannot exceed 100 characters'],
    },
  },
  {
    collection: 'bookings',
    timestamps: true,
  },
);

bookingSchema.index({ customerId: 1, createdAt: -1 });
bookingSchema.index({ plumberId: 1, scheduledAt: 1 });
bookingSchema.index({ bookingStatus: 1, scheduledAt: 1 });
bookingSchema.index({ checkoutGroupId: 1 }, { sparse: true });

export const BookingModel: BookingModelType =
  (mongoose.models.Booking as BookingModelType | undefined) ??
  model<IBooking>('Booking', bookingSchema);
