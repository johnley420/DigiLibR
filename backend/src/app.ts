import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { createApiLimiter } from './middleware/rateLimiters.js';
import { requestContext } from './middleware/requestContext.js';
import { createApiRoutes } from './routes/index.js';
import { AppError } from './utils/AppError.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.use(requestContext);
  app.use(helmet());
  app.use(cors({
    origin(origin, callback) {
      if (!origin || env.FRONTEND_ORIGIN.includes(origin)) {
        callback(null, true);
      } else {
        callback(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'This origin is not allowed.'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
    exposedHeaders: ['X-Request-Id'],
  }));
  app.use('/api', createApiLimiter());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', createApiRoutes());
  // Uploaded files are deliberately not exposed through express.static.
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
