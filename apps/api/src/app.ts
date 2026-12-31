import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';

import { environment } from './config/environment.js';
import { errorMiddleware, notFoundMiddleware } from './middlewares/errorMiddleware.js';
import { apiRateLimiter } from './middlewares/rateLimitMiddleware.js';
import { requestLoggerMiddleware } from './middlewares/requestLoggerMiddleware.js';
import { apiV1Router } from './routes/index.js';

export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  if (environment.isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(requestLoggerMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: environment.clientUrl,
      credentials: true,
    }),
  );
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use('/api/v1', apiRateLimiter, apiV1Router);

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
