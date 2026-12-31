import { Router } from 'express';

import { getHealthStatus, getLivenessStatus, getReadinessStatus } from './health.controller.js';

export const healthRouter = Router();

healthRouter.get('/health', getHealthStatus);
healthRouter.get('/health/live', getLivenessStatus);
healthRouter.get('/health/ready', getReadinessStatus);
