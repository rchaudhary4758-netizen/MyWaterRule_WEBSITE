import type { Request, Response } from 'express';
import rateLimit, { type RateLimitRequestHandler } from 'express-rate-limit';

import { ApiResponse } from '../utils/ApiResponse.js';

export interface RateLimiterOptions {
  windowMs?: number;
  limit?: number;
  message?: string;
}

function createJsonRateLimiter(options: RateLimiterOptions): RateLimitRequestHandler {
  return rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    limit: options.limit ?? 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req: Request, res: Response) => {
      ApiResponse.error(
        res,
        429,
        options.message ?? 'Too many requests. Please try again later.',
        'tooManyRequests',
      );
    },
  });
}

export function createLoginRateLimiter(options: RateLimiterOptions = {}): RateLimitRequestHandler {
  return createJsonRateLimiter({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    limit: options.limit ?? 10,
    message: options.message ?? 'Too many login attempts. Please try again later.',
  });
}

export const loginRateLimiter = createLoginRateLimiter();

// Stricter limit for 4-digit plumber PIN login to prevent brute-force guessing.
export function createPlumberLoginRateLimiter(
  options: RateLimiterOptions = {},
): RateLimitRequestHandler {
  return createJsonRateLimiter({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    limit: options.limit ?? 5,
    message:
      options.message ?? 'Too many plumber PIN attempts. Please wait 15 minutes and try again.',
  });
}

export const plumberLoginRateLimiter = createPlumberLoginRateLimiter();

export const signupRateLimiter = createJsonRateLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 15,
  message: 'Too many signup attempts. Please try again later.',
});

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: (req: Request) => req.path.startsWith('/health'),
  handler: (_req: Request, res: Response) => {
    ApiResponse.error(res, 429, 'Too many requests. Please slow down.', 'tooManyRequests');
  },
});
