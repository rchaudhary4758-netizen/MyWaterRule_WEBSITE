import { Router } from 'express';

import { authMiddleware } from '../../middlewares/authMiddleware.js';
import {
  loginRateLimiter,
  plumberLoginRateLimiter,
  signupRateLimiter,
} from '../../middlewares/rateLimitMiddleware.js';
import { validateMiddleware } from '../../middlewares/validateMiddleware.js';
import { getCurrentUser, login, logout, plumberLogin, signup } from './auth.controller.js';
import { loginSchema, plumberLoginSchema, signupSchema } from './auth.validation.js';

export const authRouter = Router();

authRouter.post('/signup', signupRateLimiter, validateMiddleware({ body: signupSchema }), signup);
authRouter.post('/login', loginRateLimiter, validateMiddleware({ body: loginSchema }), login);
authRouter.post(
  '/plumber-login',
  plumberLoginRateLimiter,
  validateMiddleware({ body: plumberLoginSchema }),
  plumberLogin,
);
authRouter.post('/logout', logout);
authRouter.get('/me', authMiddleware, getCurrentUser);
