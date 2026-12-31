import { Router } from 'express';

import { authRouter } from '../modules/auth/auth.routes.js';
import { bookingsRouter } from '../modules/bookings/bookings.routes.js';
import { contentRouter } from '../modules/content/content.routes.js';
import { healthRouter } from '../modules/health/health.routes.js';
import { ordersRouter } from '../modules/orders/orders.routes.js';
import { plumbersRouter } from '../modules/plumbers/plumbers.routes.js';
import { productsRouter } from '../modules/products/products.routes.js';
import { usersRouter } from '../modules/users/users.routes.js';

export const apiV1Router = Router();

apiV1Router.use(healthRouter);
apiV1Router.use('/auth', authRouter);
apiV1Router.use('/users', usersRouter);
apiV1Router.use('/products', productsRouter);
apiV1Router.use('/plumbers', plumbersRouter);
apiV1Router.use('/orders', ordersRouter);
apiV1Router.use('/bookings', bookingsRouter);
apiV1Router.use('/content', contentRouter);
