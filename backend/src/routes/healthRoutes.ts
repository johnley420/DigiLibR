import { Router } from 'express';
import { liveness, readiness } from '../controllers/healthController.js';

export const healthRoutes = Router();
healthRoutes.get('/', liveness);
healthRoutes.get('/ready', readiness);
