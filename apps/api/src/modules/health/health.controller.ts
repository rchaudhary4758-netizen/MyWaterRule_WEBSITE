import type { HealthStatusData } from '@my-water-rule/shared';
import type { Request, Response } from 'express';

import { getDatabaseStatus } from '../../config/database.js';
import { environment } from '../../config/environment.js';
import { ApiResponse } from '../../utils/ApiResponse.js';

export function getHealthStatus(_req: Request, res: Response): void {
  const databaseStatus = getDatabaseStatus();
  const isHealthy = databaseStatus === 'connected';

  const healthData: HealthStatusData = {
    status: isHealthy ? 'ok' : 'degraded',
    serviceName: 'my_waterRule-api',
    environment: environment.nodeEnv,
    databaseStatus,
    timestamp: new Date().toISOString(),
  };

  ApiResponse.success(res, healthData, isHealthy ? 200 : 503);
}

export function getLivenessStatus(_req: Request, res: Response): void {
  ApiResponse.success(
    res,
    {
      status: 'alive',
      serviceName: 'my_waterRule-api',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
    200,
  );
}

export function getReadinessStatus(_req: Request, res: Response): void {
  const databaseStatus = getDatabaseStatus();
  const isReady = databaseStatus === 'connected';

  ApiResponse.success(
    res,
    {
      status: isReady ? 'ready' : 'notReady',
      databaseStatus,
      timestamp: new Date().toISOString(),
    },
    isReady ? 200 : 503,
  );
}
