import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid MongoDB ObjectId');

export const INDIAN_PHONE_NUMBER_PATTERN = /^\+91[6-9]\d{9}$/;

export const phoneNumberSchema = z
  .string()
  .trim()
  .regex(
    INDIAN_PHONE_NUMBER_PATTERN,
    'Please enter a valid Indian mobile number with +91 followed by 10 digits starting with 6, 7, 8, or 9',
  );

export const addressValidationSchema = z.object({
  recipientName: z.string().trim().min(2).max(120),
  phoneNumber: phoneNumberSchema,
  streetLine1: z.string().trim().min(2).max(200),
  streetLine2: z.string().trim().max(200).optional().default(''),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(20),
  country: z.string().trim().min(2).max(100),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
