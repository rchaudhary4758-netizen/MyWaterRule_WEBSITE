import type { Request, Response } from 'express';

import type { ValidatedRequestData } from '../../middlewares/validateMiddleware.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { usersService } from './users.service.js';
import type { ListUsersQuery, UpdateUserInput } from './users.validation.js';

export const getMyProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await usersService.getProfile(req.user.userId);
  ApiResponse.success(res, result);
});

export const updateMyProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const payload = (validated?.body ?? req.body) as UpdateUserInput;
  const result = await usersService.updateProfile(req.user.userId, payload);
  ApiResponse.success(res, result, 200, 'Profile updated successfully');
});

export const listUsers = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await usersService.listUsers(validated?.query as ListUsersQuery);
  ApiResponse.success(res, result);
});

export const getUserById = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { userId } = validated?.params as { userId: string };
  const result = await usersService.getUserById(userId);
  ApiResponse.success(res, result);
});
