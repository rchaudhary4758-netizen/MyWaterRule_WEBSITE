import mongoose, { type HydratedDocument, type Model, Schema, model } from 'mongoose';

export const PRODUCT_CATEGORIES = [
  'pipes',
  'fittings',
  'faucets',
  'valves',
  'waterHeaters',
  'drainage',
  'pumps',
  'accessories',
  'tools',
  'other',
] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export interface IProduct {
  productName: string;
  slug: string;
  description: string;
  category: ProductCategory;
  brand: string;
  price: number;
  stockQuantity: number;
  images: string[];
  averageRating: number;
  totalReviews: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductDocument = HydratedDocument<IProduct>;
export type ProductModelType = Model<IProduct>;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function areValidImageUrls(urls: string[]): boolean {
  return urls.every((rawUrl) => {
    try {
      const parsed = new URL(rawUrl);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  });
}

const productSchema = new Schema<IProduct>(
  {
    productName: {
      type: String,
      required: [true, 'productName is required'],
      trim: true,
      minlength: [2, 'productName must be at least 2 characters long'],
      maxlength: [180, 'productName cannot exceed 180 characters'],
    },
    slug: {
      type: String,
      required: [true, 'slug is required'],
      trim: true,
      lowercase: true,
      match: [SLUG_PATTERN, 'slug must contain only lowercase letters, numbers, and hyphens'],
    },
    description: {
      type: String,
      required: [true, 'description is required'],
      trim: true,
      maxlength: [5000, 'description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'category is required'],
      trim: true,
      enum: {
        values: PRODUCT_CATEGORIES,
        message: `category must be one of: ${PRODUCT_CATEGORIES.join(', ')}`,
      },
    },
    brand: {
      type: String,
      required: [true, 'brand is required'],
      trim: true,
      maxlength: [100, 'brand cannot exceed 100 characters'],
    },
    price: {
      type: Number,
      required: [true, 'price is required'],
      min: [0, 'price cannot be negative'],
    },
    stockQuantity: {
      type: Number,
      required: true,
      default: 0,
      min: [0, 'stockQuantity cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'stockQuantity must be an integer',
      },
    },
    images: {
      type: [String],
      required: true,
      default: [],
      validate: {
        validator: areValidImageUrls,
        message: 'images must contain valid http or https URLs',
      },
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
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
  },
  {
    collection: 'products',
    timestamps: true,
  },
);

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ category: 1, isActive: 1, price: 1 });
productSchema.index({ brand: 1, isActive: 1 });
productSchema.index({ productName: 'text', description: 'text', brand: 'text' });

export const ProductModel: ProductModelType =
  (mongoose.models.Product as ProductModelType | undefined) ??
  model<IProduct>('Product', productSchema);
