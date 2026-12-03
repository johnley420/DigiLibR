import { Router } from 'express';
import { requireAuthentication, requireRole } from '../middleware/authorization.js';
import { modulePending } from '../controllers/foundationController.js';

export const researchRoutes = Router();
researchRoutes.use(requireAuthentication);
researchRoutes.get('/', requireRole('student', 'admin', 'superadmin'), modulePending);
researchRoutes.post('/', requireRole('admin'), modulePending);
researchRoutes.get('/:researchId', requireRole('student', 'admin', 'superadmin'), modulePending);
