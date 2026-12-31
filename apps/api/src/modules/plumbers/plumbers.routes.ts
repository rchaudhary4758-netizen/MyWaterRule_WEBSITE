import { Router } from 'express';

import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { roleMiddleware } from '../../middlewares/roleMiddleware.js';
import { validateMiddleware } from '../../middlewares/validateMiddleware.js';
import {
  adminCreatePlumber,
  adminUpdatePlumber,
  createMyPlumberProfile,
  getMyPlumberDashboard,
  getMyPlumberProfile,
  getPlumberById,
  listAdminPlumbers,
  listMasterPlumbers,
  listPlumbers,
  updateMyPlumberProfile,
  updatePlumberProfile,
} from './plumbers.controller.js';
import {
  adminCreatePlumberSchema,
  adminUpdatePlumberSchema,
  createPlumberSchema,
  listPlumbersQuerySchema,
  plumberIdParamSchema,
  updatePlumberSchema,
} from './plumbers.validation.js';

export const plumbersRouter = Router();

// Authenticated plumber self-service routes registered BEFORE `/:plumberId`.
plumbersRouter.get(
  '/me/dashboard',
  authMiddleware,
  roleMiddleware('plumber'),
  getMyPlumberDashboard,
);
plumbersRouter.get('/me', authMiddleware, roleMiddleware('plumber'), getMyPlumberProfile);
plumbersRouter.post(
  '/me',
  authMiddleware,
  roleMiddleware('plumber'),
  validateMiddleware({ body: createPlumberSchema }),
  createMyPlumberProfile,
);
plumbersRouter.patch(
  '/me',
  authMiddleware,
  roleMiddleware('plumber'),
  validateMiddleware({ body: updatePlumberSchema }),
  updateMyPlumberProfile,
);

// Admin plumber management routes (mounted BEFORE `/:plumberId`).
plumbersRouter.get(
  '/admin',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ query: listPlumbersQuerySchema }),
  listAdminPlumbers,
);
plumbersRouter.post(
  '/admin',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ body: adminCreatePlumberSchema }),
  adminCreatePlumber,
);
plumbersRouter.patch(
  '/admin/:plumberId',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ params: plumberIdParamSchema, body: adminUpdatePlumberSchema }),
  adminUpdatePlumber,
);

// Master Plumbers section: strictly requires an authenticated session.
plumbersRouter.get(
  '/masters',
  authMiddleware,
  validateMiddleware({ query: listPlumbersQuerySchema }),
  listMasterPlumbers,
);

plumbersRouter.get('/', validateMiddleware({ query: listPlumbersQuerySchema }), listPlumbers);
plumbersRouter.get(
  '/:plumberId',
  validateMiddleware({ params: plumberIdParamSchema }),
  getPlumberById,
);
plumbersRouter.post(
  '/',
  authMiddleware,
  roleMiddleware('plumber', 'admin'),
  validateMiddleware({ body: createPlumberSchema }),
  createMyPlumberProfile,
);
plumbersRouter.patch(
  '/:plumberId',
  authMiddleware,
  roleMiddleware('plumber', 'admin'),
  validateMiddleware({ params: plumberIdParamSchema, body: updatePlumberSchema }),
  updatePlumberProfile,
);
