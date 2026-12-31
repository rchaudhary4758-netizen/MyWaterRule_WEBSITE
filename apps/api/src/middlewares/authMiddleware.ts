import type { NextFunction, Request, Response } from 'express';

import { UserModel } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { ACCESS_TOKEN_COOKIE_NAME, verifyAccessToken } from '../utils/jwt.js';

function extractAccessToken(req: Request): string | null {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const cookieToken = cookies?.[ACCESS_TOKEN_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }

  const authorizationHeader = req.headers.authorization;
  if (authorizationHeader?.startsWith('Bearer ')) {
    const bearerToken = authorizationHeader.slice('Bearer '.length).trim();
    return bearerToken || null;
  }

  return null;
}

export async function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractAccessToken(req);
  if (!token) {
    next(ApiError.unauthorized('Authentication required'));
    return;
  }

  const payload = verifyAccessToken(token);
  if (!payload) {
    next(ApiError.unauthorized('Invalid or expired access token'));
    return;
  }

  try {
    // Always validate user existence, active status, and authoritative role from the database.
    const currentUser = await UserModel.findById(payload.userId).select('role isActive');
    if (!currentUser || !currentUser.isActive) {
      next(ApiError.unauthorized('Authenticated user session is no longer valid'));
      return;
    }

    req.user = {
      userId: String(currentUser._id),
      role: currentUser.role,
    };
    next();
  } catch (error) {
    next(error);
  }
}
