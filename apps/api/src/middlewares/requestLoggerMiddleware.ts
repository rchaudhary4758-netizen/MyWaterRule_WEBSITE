import crypto from 'node:crypto';

import type { NextFunction, Request, Response } from 'express';

import { logger } from '../utils/logger.js';

export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = crypto.randomUUID();
  const startedAt = process.hrtime.bigint();

  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const logMeta = {
      requestId,
      method: req.method,
      path: req.originalUrl.split('?')[0],
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    };

    if (res.statusCode >= 500) {
      logger.error('HTTP request failed', logMeta);
    } else if (res.statusCode >= 400) {
      logger.warn('HTTP request completed with client error', logMeta);
    } else {
      logger.info('HTTP request completed', logMeta);
    }
  });

  next();
}
