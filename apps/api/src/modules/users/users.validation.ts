import { z } from 'zod';

import {
  objectIdSchema,
  paginationQuerySchema,
  phoneNumberSchema,
} from '../../utils/validation.js';
import { USER_ROLES } from './users.model.js';

export const userIdParamSchema = z.object({
  userId: objectIdSchema,
});

const avatarUrlSchema = z
  .string()
  .trim()
  .max(500, 'Avatar URL cannot exceed 500 characters')
  .refine(
    (value) => {
      if (value === '') {
        return true;
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Avatar URL must start with http:// or https://' },
  );

export const updateUserSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phoneNumber: phoneNumberSchema.optional(),
    avatarUrl: avatarUrlSchema.optional(),
    businessName: z.string().trim().max(120).optional(),
    bio: z.string().trim().max(400).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listUsersQuerySchema = paginationQuerySchema.extend({
  role: z.enum(USER_ROLES).optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
