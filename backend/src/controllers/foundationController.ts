import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';

export const modulePending: RequestHandler = (_request, _response, next) => {
  next(new AppError(501, 'MODULE_PENDING', 'This module is scheduled for a later development phase.'));
};
