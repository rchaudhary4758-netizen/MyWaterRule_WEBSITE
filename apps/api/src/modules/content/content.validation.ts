import { z } from 'zod';

const optionalImageUrlSchema = z
  .string()
  .trim()
  .max(600)
  .refine(
    (raw) => {
      if (!raw) {
        return true;
      }
      if (raw.startsWith('/')) {
        return true;
      }
      try {
        const parsed = new URL(raw);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Image URL must start with http://, https://, or /' },
  )
  .optional()
  .default('');

export const updateAboutContentSchema = z
  .object({
    heroBadge: z.string().trim().min(1).max(80),
    heroTitle: z.string().trim().min(1).max(160),
    heroHighlight: z.string().trim().max(160).default(''),
    heroSubtitle: z.string().trim().min(1).max(1000),
    heroImageUrl: optionalImageUrlSchema,
    achievements: z
      .array(
        z
          .object({
            value: z.string().trim().min(1).max(40),
            label: z.string().trim().min(1).max(100),
            detail: z.string().trim().min(1).max(400),
          })
          .strict(),
      )
      .max(12),
    projects: z
      .array(
        z
          .object({
            id: z.string().trim().min(1).max(80),
            title: z.string().trim().min(1).max(160),
            category: z.string().trim().min(1).max(80),
            location: z.string().trim().min(1).max(100),
            year: z.string().trim().min(1).max(20),
            imageUrl: optionalImageUrlSchema,
            summary: z.string().trim().min(1).max(1000),
            highlights: z.array(z.string().trim().min(1).max(240)).max(10).default([]),
          })
          .strict(),
      )
      .max(30),
    principles: z
      .array(
        z
          .object({
            title: z.string().trim().min(1).max(120),
            description: z.string().trim().min(1).max(500),
          })
          .strict(),
      )
      .max(12),
  })
  .strict();

export type UpdateAboutContentInput = z.infer<typeof updateAboutContentSchema>;
