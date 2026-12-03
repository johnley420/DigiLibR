import type { RequestHandler } from 'express';
import { getDatabaseReadiness, getLiveness } from '../services/healthService.js';

export const liveness: RequestHandler = (_request, response) => {
  response.json({ success: true, data: getLiveness() });
};

export const readiness: RequestHandler = async (_request, response) => {
  response.json({ success: true, data: await getDatabaseReadiness() });
};
