import { Router } from 'express';
import { requireAuthentication, requireRole } from '../middleware/authorization.js';
import { profile } from '../controllers/authController.js';
import { dashboard, downloadResearchDocument, listResearch, researchOptions, searchHistory, selectResearchType, viewResearchDocument } from '../controllers/studentController.js';

export const studentRoutes = Router();
studentRoutes.use(requireAuthentication, requireRole('student'));
studentRoutes.get('/dashboard', dashboard);
studentRoutes.get('/research/options', researchOptions);
studentRoutes.get('/research/:id/view', viewResearchDocument);
studentRoutes.get('/research/:id/download', downloadResearchDocument);
studentRoutes.post('/research/:type/select', selectResearchType);
studentRoutes.get('/research/:type', listResearch);
studentRoutes.get('/history', searchHistory);
studentRoutes.get('/profile', profile);
