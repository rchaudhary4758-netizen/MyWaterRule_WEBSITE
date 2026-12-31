import type { Request, Response } from 'express';

import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { contentService } from './content.service.js';
import type { UpdateAboutContentInput } from './content.validation.js';

export const getAboutContent = asyncHandler(async (_req: Request, res: Response) => {
  const content = await contentService.getAboutContent();
  ApiResponse.success(res, content);
});

export const updateAboutContent = asyncHandler(async (req: Request, res: Response) => {
  const updated = await contentService.updateAboutContent(req.body as UpdateAboutContentInput);
  ApiResponse.success(res, updated, 200, 'About page updated successfully');
});
