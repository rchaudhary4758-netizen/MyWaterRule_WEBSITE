import { Router } from 'express';

import { authMiddleware } from '../../middlewares/authMiddleware.js';
import { roleMiddleware } from '../../middlewares/roleMiddleware.js';
import { validateMiddleware } from '../../middlewares/validateMiddleware.js';
import { getAboutContent, updateAboutContent } from './content.controller.js';
import { updateAboutContentSchema } from './content.validation.js';

export const contentRouter = Router();

contentRouter.get('/about', getAboutContent);
contentRouter.put(
  '/about',
  authMiddleware,
  roleMiddleware('admin'),
  validateMiddleware({ body: updateAboutContentSchema }),
  updateAboutContent,
);
