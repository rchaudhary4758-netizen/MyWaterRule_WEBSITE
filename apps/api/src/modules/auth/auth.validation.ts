import { z } from 'zod';

import { phoneNumberSchema } from '../../utils/validation.js';

// Strict schema intentionally omits `role` so public signup can never escalate privileges.
export const signupSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.string().trim().email().toLowerCase(),
    phoneNumber: phoneNumberSchema,
    password: z.string().min(8).max(128),
  })
  .strict();

export const plumberPinSchema = z
  .string()
  .trim()
  .regex(/^\d{4}$/, 'Secret PIN must be exactly 4 digits');

export const loginSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1).max(128),
  })
  .strict();

export const plumberLoginSchema = z
  .object({
    phoneNumber: phoneNumberSchema,
    secretPin: plumberPinSchema,
  })
  .strict();

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PlumberLoginInput = z.infer<typeof plumberLoginSchema>;
