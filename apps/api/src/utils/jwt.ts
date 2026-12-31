import type { CookieOptions } from 'express';
import jwt, { type SignOptions } from 'jsonwebtoken';

import { environment } from '../config/environment.js';
import { USER_ROLES, type UserRole } from '../models/user.model.js';

export const ACCESS_TOKEN_COOKIE_NAME = 'accessToken';

const JWT_ALGORITHM = 'HS256';
const DEFAULT_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;

export interface AccessTokenPayload {
  userId: string;
  role: UserRole;
}

const DURATION_UNITS_MS: Record<string, number> = {
  ms: 1,
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export function parseDurationToMs(duration: string): number {
  const match = /^(\d+)(ms|s|m|h|d)$/.exec(duration.trim());
  if (!match) {
    return DEFAULT_COOKIE_MAX_AGE_MS;
  }

  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = unit ? DURATION_UNITS_MS[unit] : undefined;

  if (!Number.isFinite(amount) || amount <= 0 || !multiplier) {
    return DEFAULT_COOKIE_MAX_AGE_MS;
  }

  return amount * multiplier;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  const options: SignOptions = {
    algorithm: JWT_ALGORITHM,
    expiresIn: environment.jwtAccessExpiresIn as SignOptions['expiresIn'],
  };

  return jwt.sign(payload, environment.jwtAccessSecret, options);
}

export function verifyAccessToken(token: string): AccessTokenPayload | null {
  try {
    const decoded = jwt.verify(token, environment.jwtAccessSecret, {
      algorithms: [JWT_ALGORITHM],
    }) as { userId?: unknown; sub?: unknown; role?: unknown };

    const rawUserId = decoded.userId ?? decoded.sub;
    const isValidRole =
      typeof decoded.role === 'string' && USER_ROLES.includes(decoded.role as UserRole);

    if (typeof rawUserId !== 'string' || !rawUserId.trim() || !isValidRole) {
      return null;
    }

    return {
      userId: rawUserId,
      role: decoded.role as UserRole,
    };
  } catch {
    return null;
  }
}

export function getAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: environment.isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: parseDurationToMs(environment.jwtAccessExpiresIn),
  };
}

export function getClearAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: environment.isProduction,
    sameSite: 'lax',
    path: '/',
  };
}
