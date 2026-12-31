import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';

import { environment } from '../config/environment.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { logger } from '../utils/logger.js';
import { isDuplicateKeyError } from '../utils/mongoErrors.js';

interface BodyParserSyntaxError extends SyntaxError {
  status?: number;
  body?: unknown;
}

interface MongoDuplicateKeyError extends Error {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

function isInvalidJsonError(error: unknown): error is BodyParserSyntaxError {
  return (
    error instanceof SyntaxError &&
    'body' in error &&
    (error as BodyParserSyntaxError).status === 400
  );
}

export function notFoundMiddleware(_req: Request, res: Response): void {
  ApiResponse.error(res, 404, 'Route not found', 'routeNotFound');
}

export function errorMiddleware(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ApiError) {
    ApiResponse.error(res, error.statusCode, error.message, error.code, error.details);
    return;
  }

  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    ApiResponse.error(res, 400, 'Validation failed', 'validationError', details);
    return;
  }

  if (isInvalidJsonError(error)) {
    ApiResponse.error(res, 400, 'Invalid JSON payload', 'invalidJsonPayload');
    return;
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const details = Object.entries(error.errors).map(([field, fieldError]) => ({
      field,
      message: fieldError.message,
    }));
    ApiResponse.error(res, 400, 'Database validation failed', 'databaseValidationError', details);
    return;
  }

  if (error instanceof mongoose.Error.CastError) {
    ApiResponse.error(res, 400, `Invalid value for field: ${error.path}`, 'invalidIdentifier');
    return;
  }

  if (isDuplicateKeyError(error)) {
    const duplicateFields = Object.keys((error as MongoDuplicateKeyError).keyPattern ?? {});
    const message =
      duplicateFields.length > 0
        ? `Duplicate value for field(s): ${duplicateFields.join(', ')}`
        : 'Duplicate resource conflict';
    ApiResponse.error(res, 409, message, 'duplicateKeyError');
    return;
  }

  if (error instanceof Error) {
    logger.error('Unhandled API error', {
      error: error.message,
      ...(environment.isProduction ? {} : { stack: error.stack }),
    });
  } else {
    logger.error('Unexpected non-error thrown');
  }

  ApiResponse.error(res, 500, 'Internal server error', 'internalServerError');
}
