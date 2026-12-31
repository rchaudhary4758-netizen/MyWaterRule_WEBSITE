import { z } from 'zod';

import {
  objectIdSchema,
  paginationQuerySchema,
  phoneNumberSchema,
} from '../../utils/validation.js';

export const plumberIdParamSchema = z.object({
  plumberId: objectIdSchema,
});

const optionalImageUrlSchema = z
  .string()
  .trim()
  .refine(
    (rawUrl) => {
      if (!rawUrl) {
        return true;
      }
      try {
        const parsed = new URL(rawUrl);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Profile image must be a valid http or https URL' },
  );

// Strict schema prevents plumbers from spoofing `userId`, `hourlyRate`, `isVerified`, `isMaster`, `averageRating`, or `totalReviews`.
export const createPlumberSchema = z
  .object({
    profileImageUrl: optionalImageUrlSchema.optional().default(''),
    experienceYears: z.coerce.number().int().min(0).max(80),
    specializations: z.array(z.string().trim().min(1)).default([]),
    bio: z.string().trim().max(1000).optional().default(''),
    serviceAreas: z.array(z.string().trim().min(1)).default([]),
    isAvailable: z.boolean().optional().default(true),
  })
  .strict();

export const updatePlumberSchema = createPlumberSchema
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listPlumbersQuerySchema = paginationQuerySchema.extend({
  serviceArea: z.string().trim().optional(),
  specialization: z.string().trim().optional(),
  isAvailable: z.enum(['true', 'false']).optional(),
});

export type CreatePlumberInput = z.infer<typeof createPlumberSchema>;
export type UpdatePlumberInput = z.infer<typeof updatePlumberSchema>;
export type ListPlumbersQuery = z.infer<typeof listPlumbersQuerySchema>;

const optionalSecretPinSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Secret PIN must be exactly 4 digits')
  .optional();

export const adminCreatePlumberSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().toLowerCase(),
    phoneNumber: phoneNumberSchema,
    password: z.string().min(8).max(128),
    secretPin: optionalSecretPinSchema,
    profileImageUrl: optionalImageUrlSchema.optional().default(''),
    experienceYears: z.coerce.number().int().min(0).max(80),
    specializations: z.array(z.string().trim().min(1)).default([]),
    bio: z.string().trim().max(1000).optional().default(''),
    serviceAreas: z.array(z.string().trim().min(1)).default([]),
    hourlyRate: z.coerce.number().min(0),
    isAvailable: z.boolean().optional().default(true),
    isVerified: z.boolean().optional().default(true),
    isMaster: z.boolean().optional().default(false),
  })
  .strict();

export const adminUpdatePlumberSchema = z
  .object({
    secretPin: optionalSecretPinSchema,
    profileImageUrl: optionalImageUrlSchema.optional(),
    experienceYears: z.coerce.number().int().min(0).max(80).optional(),
    specializations: z.array(z.string().trim().min(1)).optional(),
    bio: z.string().trim().max(1000).optional(),
    serviceAreas: z.array(z.string().trim().min(1)).optional(),
    hourlyRate: z.coerce.number().min(0).optional(),
    isAvailable: z.boolean().optional(),
    isVerified: z.boolean().optional(),
    isMaster: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export type AdminCreatePlumberInput = z.infer<typeof adminCreatePlumberSchema>;
export type AdminUpdatePlumberInput = z.infer<typeof adminUpdatePlumberSchema>;
