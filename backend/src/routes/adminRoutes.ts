import { Router } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { requireAuthentication, requireRole } from '../middleware/authorization.js';
import { profile } from '../controllers/authController.js';
import { adminDashboard } from '../controllers/dashboardController.js';
import { archiveResearch, createResearch, deleteResearch, getResearch, listResearch, replaceResearchPdf, restoreResearch, updateResearch } from '../controllers/adminResearchController.js';
import { createStudent, getStudent, listStudentLogs, listStudents, setStudentStatus, updateStudent } from '../controllers/adminStudentController.js';

export const adminRoutes = Router();
const pdfUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: env.MAX_PDF_SIZE_MB * 1024 * 1024, files: 1 } });

adminRoutes.use(requireAuthentication, requireRole('admin'));
adminRoutes.get('/dashboard', adminDashboard);
adminRoutes.get('/research', listResearch);
adminRoutes.post('/research', pdfUpload.single('pdf'), createResearch);
adminRoutes.get('/research/:id', getResearch);
adminRoutes.put('/research/:id', pdfUpload.none(), updateResearch);
adminRoutes.put('/research/:id/pdf', pdfUpload.single('pdf'), replaceResearchPdf);
adminRoutes.post('/research/:id/archive', archiveResearch);
adminRoutes.post('/research/:id/restore', restoreResearch);
adminRoutes.delete('/research/:id', deleteResearch);
adminRoutes.get('/students', listStudents);
adminRoutes.post('/students', createStudent);
adminRoutes.get('/students/:id', getStudent);
adminRoutes.put('/students/:id', updateStudent);
adminRoutes.post('/students/:id/status', setStudentStatus);
adminRoutes.get('/student-logs', listStudentLogs);
adminRoutes.get('/profile', profile);
