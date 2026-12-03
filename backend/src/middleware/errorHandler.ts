import type { ErrorRequestHandler, RequestHandler } from 'express';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

export const notFound: RequestHandler = (_request, _response, next) => {
  next(new AppError(404, 'NOT_FOUND', 'The requested API endpoint was not found.'));
};

export const errorHandler: ErrorRequestHandler = (error: unknown, request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  let applicationError = error instanceof AppError ? error : undefined;
  if (!applicationError && error instanceof Error && 'type' in error) {
    if (error.type === 'entity.parse.failed') {
      applicationError = new AppError(400, 'INVALID_JSON', 'The request body contains invalid JSON.');
    } else if (error.type === 'entity.too.large') {
      applicationError = new AppError(413, 'PAYLOAD_TOO_LARGE', 'The request exceeds the allowed size.');
    }
  }
  if (!applicationError && error instanceof multer.MulterError) {
    applicationError = new AppError(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400, error.code, error.code === 'LIMIT_FILE_SIZE' ? 'The uploaded file exceeds the allowed size.' : 'The uploaded file could not be processed.');
  }
  const status = applicationError?.statusCode ?? 500;
  if (status >= 500) {
    logger.error('Request could not be completed', {
      requestId: request.requestId,
      code: applicationError?.code ?? 'INTERNAL_ERROR',
      errorType: error instanceof Error ? error.name : 'UnknownError',
    });
  }
  response.status(status).json({
    success: false,
    error: {
      code: applicationError?.code ?? 'INTERNAL_ERROR',
      message: applicationError?.message ?? 'Something went wrong. Please try again later.',
      ...(applicationError?.fields ? { fields: applicationError.fields } : {}),
    },
    requestId: request.requestId,
  });
};
