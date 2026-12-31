import type { NextFunction, Request, RequestHandler, Response } from 'express';

import type { UserRole } from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';

export function roleMiddleware(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(ApiError.unauthorized('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(ApiError.forbidden('You do not have permission to access this resource'));
      return;
    }

    next();
  };
}
