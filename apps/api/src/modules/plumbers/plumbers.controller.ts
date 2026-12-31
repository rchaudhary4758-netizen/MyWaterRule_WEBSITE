import type { Request, Response } from 'express';

import type { ValidatedRequestData } from '../../middlewares/validateMiddleware.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { plumbersService } from './plumbers.service.js';
import type {
  AdminCreatePlumberInput,
  AdminUpdatePlumberInput,
  CreatePlumberInput,
  ListPlumbersQuery,
  UpdatePlumberInput,
} from './plumbers.validation.js';

export const listPlumbers = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await plumbersService.listPlumbers(validated?.query as ListPlumbersQuery, {
    mastersOnly: false,
  });
  ApiResponse.success(res, result);
});

export const listMasterPlumbers = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await plumbersService.listPlumbers(validated?.query as ListPlumbersQuery, {
    mastersOnly: true,
  });
  ApiResponse.success(res, result);
});

export const listAdminPlumbers = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await plumbersService.listPlumbers(validated?.query as ListPlumbersQuery, {
    includeAll: true,
  });
  ApiResponse.success(res, result);
});

export const adminCreatePlumber = asyncHandler(async (req: Request, res: Response) => {
  const result = await plumbersService.adminCreatePlumber(req.body as AdminCreatePlumberInput);
  ApiResponse.success(res, result, 201, 'Plumber created successfully');
});

export const adminUpdatePlumber = asyncHandler(async (req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { plumberId } = validated?.params as { plumberId: string };
  const result = await plumbersService.adminUpdatePlumber(
    plumberId,
    req.body as AdminUpdatePlumberInput,
  );
  ApiResponse.success(res, result, 200, 'Plumber updated successfully');
});

export const getPlumberById = asyncHandler(async (req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { plumberId } = validated?.params as { plumberId: string };
  const result = await plumbersService.getPlumberById(plumberId, {
    includeMasters: Boolean(req.user),
  });
  ApiResponse.success(res, result);
});

export const getMyPlumberProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await plumbersService.getOwnProfile(req.user.userId);
  ApiResponse.success(res, result);
});

export const getMyPlumberDashboard = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await plumbersService.getOwnDashboard(req.user.userId);
  ApiResponse.success(res, result);
});

export const createMyPlumberProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await plumbersService.createOwnProfile(
    req.user.userId,
    req.body as CreatePlumberInput,
  );
  ApiResponse.success(res, result, 201, 'Plumber profile created successfully');
});

export const updateMyPlumberProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const result = await plumbersService.updateOwnProfile(
    req.user.userId,
    req.body as UpdatePlumberInput,
  );
  ApiResponse.success(res, result, 200, 'Plumber profile updated successfully');
});

export const updatePlumberProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw ApiError.unauthorized();
  }
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { plumberId } = validated?.params as { plumberId: string };
  const result = await plumbersService.updatePlumberProfileById(
    plumberId,
    req.user.userId,
    req.user.role,
    req.body as UpdatePlumberInput,
  );
  ApiResponse.success(res, result, 200, 'Plumber profile updated successfully');
});
