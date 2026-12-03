import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { logger } from '../utils/logger.js';

export const requestContext: RequestHandler = (request, response, next) => {
  const startedAt = performance.now();
  const path = request.path;
  request.requestId = randomUUID();
  response.setHeader('X-Request-Id', request.requestId);
  response.on('finish', () => {
    logger.info('HTTP request completed', {
      requestId: request.requestId,
      method: request.method,
      // Excludes query strings, which may eventually contain names or search terms.
      path,
      status: response.statusCode,
      durationMs: Math.round(performance.now() - startedAt),
    });
  });
  next();
};
