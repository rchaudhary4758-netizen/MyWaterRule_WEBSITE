import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AnyZodObject, ZodEffects, ZodError, ZodIssue } from 'zod';

import { ApiError } from '../utils/ApiError.js';

type ValidationSchema = AnyZodObject | ZodEffects<AnyZodObject>;

export interface RequestValidationSchemas {
  body?: ValidationSchema;
  query?: ValidationSchema;
  params?: ValidationSchema;
}

export interface ValidatedRequestData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

function formatZodIssues(
  target: string,
  error: ZodError,
): Array<{ field: string; message: string }> {
  return error.issues.map((issue: ZodIssue) => ({
    field: issue.path.length > 0 ? `${target}.${issue.path.join('.')}` : target,
    message: issue.message,
  }));
}

export function validateMiddleware(schemas: RequestValidationSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const validationErrors: Array<{ field: string; message: string }> = [];
    const validated: ValidatedRequestData = {};

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        validationErrors.push(...formatZodIssues('params', result.error));
      } else {
        validated.params = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        validationErrors.push(...formatZodIssues('query', result.error));
      } else {
        validated.query = result.data;
      }
    }

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        validationErrors.push(...formatZodIssues('body', result.error));
      } else {
        validated.body = result.data;
        req.body = result.data;
      }
    }

    if (validationErrors.length > 0) {
      next(ApiError.badRequest('Validation failed', validationErrors));
      return;
    }

    res.locals.validated = validated;
    next();
  };
}
