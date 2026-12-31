import mongoose, { type HydratedDocument, type Model, Schema, type Types, model } from 'mongoose';

export interface IPlumber {
  userId: Types.ObjectId;
  profileImageUrl: string;
  experienceYears: number;
  specializations: string[];
  bio: string;
  serviceAreas: string[];
  hourlyRate: number;
  averageRating: number;
  totalReviews: number;
  isAvailable: boolean;
  isVerified: boolean;
  isMaster: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type PlumberDocument = HydratedDocument<IPlumber>;
export type PlumberModelType = Model<IPlumber>;

function hasOnlyNonEmptyStrings(values: string[]): boolean {
  return values.every((value) => value.trim().length > 0);
}

function isValidOptionalImageUrl(rawUrl: string): boolean {
  if (!rawUrl) {
    return true;
  }
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const plumberSchema = new Schema<IPlumber>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'userId is required'],
    },
    profileImageUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: isValidOptionalImageUrl,
        message: 'profileImageUrl must be a valid http or https URL',
      },
    },
    experienceYears: {
      type: Number,
      required: [true, 'experienceYears is required'],
      min: [0, 'experienceYears cannot be negative'],
      max: [80, 'experienceYears cannot exceed 80'],
      validate: {
        validator: Number.isInteger,
        message: 'experienceYears must be an integer',
      },
    },
    specializations: {
      type: [String],
      required: true,
      default: [],
      set: (values: string[]) => values.map((value) => value.trim()),
      validate: {
        validator: hasOnlyNonEmptyStrings,
        message: 'specializations entries cannot be empty',
      },
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [1000, 'bio cannot exceed 1000 characters'],
      default: '',
    },
    serviceAreas: {
      type: [String],
      required: true,
      default: [],
      set: (values: string[]) => values.map((value) => value.trim()),
      validate: {
        validator: hasOnlyNonEmptyStrings,
        message: 'serviceAreas entries cannot be empty',
      },
    },
    hourlyRate: {
      type: Number,
      required: [true, 'hourlyRate is required'],
      min: [0, 'hourlyRate cannot be negative'],
    },
    averageRating: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'averageRating cannot be less than 0'],
      max: [5, 'averageRating cannot exceed 5'],
    },
    totalReviews: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'totalReviews cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'totalReviews must be an integer',
      },
    },
    isAvailable: {
      type: Boolean,
      required: true,
      default: true,
    },
    isVerified: {
      type: Boolean,
      required: true,
      default: false,
    },
    isMaster: {
      type: Boolean,
      required: true,
      default: false,
    },
  },
  {
    collection: 'plumbers',
    timestamps: true,
  },
);

plumberSchema.index({ userId: 1 }, { unique: true });
plumberSchema.index({ isAvailable: 1, isVerified: 1, averageRating: -1 });
plumberSchema.index({ isVerified: 1, isMaster: 1, isAvailable: 1, averageRating: -1 });
plumberSchema.index({ serviceAreas: 1 });
plumberSchema.index({ specializations: 1 });

export const PlumberModel: PlumberModelType =
  (mongoose.models.Plumber as PlumberModelType | undefined) ??
  model<IPlumber>('Plumber', plumberSchema);
