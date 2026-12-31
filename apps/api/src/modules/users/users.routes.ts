import { Router } from 'express';

import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { roleMiddleware } from '../../middlewares/roleMiddleware.js';
import { validateMiddleware } from '../../middlewares/validateMiddleware.js';
import { getMyProfile, getUserById, listUsers, updateMyProfile } from './users.controller.js';
import { listUsersQuerySchema, updateUserSchema, userIdParamSchema } from './users.validation.js';

export const usersRouter = Router();

usersRouter.get('/me', authMiddleware, getMyProfile);
usersRouter.patch(
  '/me',
  authMiddleware,
  validateMiddleware({ body: updateUserSchema }),
  updateMyProfile,
);
usersRouter.get(
  '/',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ query: listUsersQuerySchema }),
  listUsers,
);
usersRouter.get(
  '/:userId',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ params: userIdParamSchema }),
  getUserById,
);
