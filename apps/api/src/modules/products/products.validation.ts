import { z } from 'zod';

import { objectIdSchema, paginationQuerySchema } from '../../utils/validation.js';
import { PRODUCT_CATEGORIES } from './products.model.js';

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    'Slug must contain only lowercase letters, numbers, and hyphens',
  );

const imageUrlSchema = z
  .string()
  .trim()
  .url('Each image must be a valid URL')
  .refine((url) => url.startsWith('http://') || url.startsWith('https://'), {
    message: 'Image URL must use http or https protocol',
  });

export const productIdParamSchema = z.object({
  productId: objectIdSchema,
});

export const createProductSchema = z.object({
  productName: z.string().trim().min(2).max(180),
  slug: slugSchema.optional(),
  description: z.string().trim().min(1).max(5000),
  category: z.enum(PRODUCT_CATEGORIES),
  brand: z.string().trim().min(1).max(100),
  price: z.coerce.number().min(0),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  images: z.array(imageUrlSchema).default([]),
  isActive: z.boolean().default(true),
});

export const updateProductSchema = createProductSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update',
  });

export const listProductsQuerySchema = paginationQuerySchema.extend({
  category: z.enum(PRODUCT_CATEGORIES).optional(),
  brand: z.string().trim().optional(),
  search: z.string().trim().optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
