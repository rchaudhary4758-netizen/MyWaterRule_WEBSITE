import type { Request, Response } from 'express';

import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import {
  ACCESS_TOKEN_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
} from '../../utils/jwt.js';
import { authService } from './auth.service.js';
import type { LoginInput, PlumberLoginInput, SignupInput } from './auth.validation.js';

export const signup = asyncHandler(async (req: Request, res: Response) => {
  const { user, accessToken } = await authService.signup(req.body as SignupInput);

  res.cookie(ACCESS_TOKEN_COOKIE_NAME, accessToken, getAuthCookieOptions());
  ApiResponse.success(res, { user }, 201, 'Account created successfully');
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { user, accessToken } = await authService.login(req.body as LoginInput);

  res.cookie(ACCESS_TOKEN_COOKIE_NAME, accessToken, getAuthCookieOptions());
  ApiResponse.success(res, { user }, 200, 'Login successful');
});

export const plumberLogin = asyncHandler(async (req: Request, res: Response) => {
  const { user, accessToken } = await authService.plumberLogin(req.body as PlumberLoginInput);

  res.cookie(ACCESS_TOKEN_COOKIE_NAME, accessToken, getAuthCookieOptions());
  ApiResponse.success(res, { user }, 200, 'Plumber login successful');
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.clearCookie(ACCESS_TOKEN_COOKIE_NAME, getClearAuthCookieOptions());
  ApiResponse.success(res, null, 200, 'Logout successful');
});

export const getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized('Authentication required');
  }

  const user = await authService.getCurrentUser(req.user.userId);
  ApiResponse.success(res, { user });
});
