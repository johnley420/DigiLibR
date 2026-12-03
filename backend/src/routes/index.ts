import { Router } from 'express';
import { adminRoutes } from './adminRoutes.js';
import { createAuthRoutes } from './authRoutes.js';
import { authenticateSession } from '../middleware/authentication.js';
import { protectSessionMutation } from '../middleware/csrf.js';
import { healthRoutes } from './healthRoutes.js';
import { researchRoutes } from './researchRoutes.js';
import { studentRoutes } from './studentRoutes.js';
import { superadminRoutes } from './superadminRoutes.js';

export function createApiRoutes() {
  const apiRoutes = Router();
  apiRoutes.use('/health', healthRoutes);
  apiRoutes.use(authenticateSession, protectSessionMutation);
  apiRoutes.use('/auth', createAuthRoutes());
  apiRoutes.use('/student', studentRoutes);
  apiRoutes.use('/admin', adminRoutes);
  apiRoutes.use('/superadmin', superadminRoutes);
  apiRoutes.use('/research', researchRoutes);
  return apiRoutes;
}
