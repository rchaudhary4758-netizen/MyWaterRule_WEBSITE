import type { Request, Response } from 'express';

import type { ValidatedRequestData } from '../../middlewares/validateMiddleware.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { productsService } from './products.service.js';
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from './products.validation.js';

export const listProducts = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await productsService.listProducts(validated?.query as ListProductsQuery, {
    includeInactive: false,
  });
  ApiResponse.success(res, result);
});

export const listAdminProducts = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const result = await productsService.listProducts(validated?.query as ListProductsQuery, {
    includeInactive: true,
  });
  ApiResponse.success(res, result);
});

export const getAdminDashboardSummary = asyncHandler(async (_req: Request, res: Response) => {
  const result = await productsService.getAdminDashboardSummary();
  ApiResponse.success(res, result);
});

export const getProductById = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { productId } = validated?.params as { productId: string };
  const result = await productsService.getProductById(productId, { includeInactive: false });
  ApiResponse.success(res, result);
});

export const getAdminProductById = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { productId } = validated?.params as { productId: string };
  const result = await productsService.getProductById(productId, { includeInactive: true });
  ApiResponse.success(res, result);
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const result = await productsService.createProduct(req.body as CreateProductInput);
  ApiResponse.success(res, result, 201, 'Product created successfully');
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { productId } = validated?.params as { productId: string };
  const result = await productsService.updateProduct(productId, req.body as UpdateProductInput);
  ApiResponse.success(res, result, 200, 'Product updated successfully');
});

export const deleteProduct = asyncHandler(async (_req: Request, res: Response) => {
  const validated = res.locals.validated as ValidatedRequestData | undefined;
  const { productId } = validated?.params as { productId: string };
  const result = await productsService.deleteProduct(productId);
  ApiResponse.success(res, result, 200, 'Product deleted successfully');
});
