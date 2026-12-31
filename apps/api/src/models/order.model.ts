import mongoose, { type HydratedDocument, type Model, Schema, type Types, model } from 'mongoose';

export const PAYMENT_METHODS = ['card', 'upi', 'netBanking', 'cashOnDelivery'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface IOrderItem {
  productId: Types.ObjectId;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
}

export interface IAddress {
  recipientName: string;
  phoneNumber: string;
  streetLine1: string;
  streetLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

export interface IOrder {
  customerId: Types.ObjectId;
  items: IOrderItem[];
  totalAmount: number;
  shippingAddress: IAddress;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  checkoutGroupId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderDocument = HydratedDocument<IOrder>;
export type OrderModelType = Model<IOrder>;

export const addressSchema = new Schema<IAddress>(
  {
    recipientName: {
      type: String,
      required: [true, 'recipientName is required'],
      trim: true,
      maxlength: [120, 'recipientName cannot exceed 120 characters'],
    },
    phoneNumber: {
      type: String,
      required: [true, 'phoneNumber is required'],
      trim: true,
      match: [/^\+?[1-9]\d{6,14}$/, 'phoneNumber must be a valid phone number (7-15 digits)'],
    },
    streetLine1: {
      type: String,
      required: [true, 'streetLine1 is required'],
      trim: true,
      maxlength: [200, 'streetLine1 cannot exceed 200 characters'],
    },
    streetLine2: {
      type: String,
      trim: true,
      maxlength: [200, 'streetLine2 cannot exceed 200 characters'],
      default: '',
    },
    city: {
      type: String,
      required: [true, 'city is required'],
      trim: true,
      maxlength: [100, 'city cannot exceed 100 characters'],
    },
    state: {
      type: String,
      required: [true, 'state is required'],
      trim: true,
      maxlength: [100, 'state cannot exceed 100 characters'],
    },
    postalCode: {
      type: String,
      required: [true, 'postalCode is required'],
      trim: true,
      maxlength: [20, 'postalCode cannot exceed 20 characters'],
    },
    country: {
      type: String,
      required: [true, 'country is required'],
      trim: true,
      maxlength: [100, 'country cannot exceed 100 characters'],
    },
  },
  { _id: false },
);

const orderItemSchema = new Schema<IOrderItem>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: [true, 'productId is required'],
    },
    productName: {
      type: String,
      required: [true, 'productName is required'],
      trim: true,
      maxlength: [180, 'productName cannot exceed 180 characters'],
    },
    unitPrice: {
      type: Number,
      required: [true, 'unitPrice is required'],
      min: [0, 'unitPrice cannot be negative'],
    },
    quantity: {
      type: Number,
      required: [true, 'quantity is required'],
      min: [1, 'quantity must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'quantity must be an integer',
      },
    },
    subtotal: {
      type: Number,
      required: [true, 'subtotal is required'],
      min: [0, 'subtotal cannot be negative'],
    },
  },
  { _id: false },
);

const orderSchema = new Schema<IOrder>(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'customerId is required'],
    },
    items: {
      type: [orderItemSchema],
      required: [true, 'items are required'],
      validate: {
        validator: (items: IOrderItem[]) => items.length > 0,
        message: 'items must contain at least one product',
      },
    },
    totalAmount: {
      type: Number,
      required: [true, 'totalAmount is required'],
      min: [0, 'totalAmount cannot be negative'],
    },
    shippingAddress: {
      type: addressSchema,
      required: [true, 'shippingAddress is required'],
    },
    paymentMethod: {
      type: String,
      required: [true, 'paymentMethod is required'],
      enum: {
        values: PAYMENT_METHODS,
        message: `paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}`,
      },
    },
    paymentStatus: {
      type: String,
      required: true,
      default: 'pending',
      enum: {
        values: PAYMENT_STATUSES,
        message: `paymentStatus must be one of: ${PAYMENT_STATUSES.join(', ')}`,
      },
    },
    orderStatus: {
      type: String,
      required: true,
      default: 'pending',
      enum: {
        values: ORDER_STATUSES,
        message: `orderStatus must be one of: ${ORDER_STATUSES.join(', ')}`,
      },
    },
    checkoutGroupId: {
      type: String,
      trim: true,
      maxlength: [100, 'checkoutGroupId cannot exceed 100 characters'],
    },
  },
  {
    collection: 'orders',
    timestamps: true,
  },
);

orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ orderStatus: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ checkoutGroupId: 1 }, { sparse: true });

export const OrderModel: OrderModelType =
  (mongoose.models.Order as OrderModelType | undefined) ?? model<IOrder>('Order', orderSchema);
