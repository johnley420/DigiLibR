import { Router } from 'express';
import { adminLogin, cancelVerification, logout, requireAnonymous, session, studentLogin, superAdminLogin, verifyAdmin, verifySuperAdmin } from '../controllers/authController.js';
import { createAuthenticationLimiter } from '../middleware/rateLimiters.js';
import { requireCsrf } from '../middleware/csrf.js';
import { validateBody } from '../middleware/validate.js';
import { adminLoginSchema, adminVerificationSchema, studentLoginSchema, superAdminLoginSchema, superAdminVerificationSchema } from '../validators/authValidators.js';

export function createAuthRoutes() {
  const router = Router();
  const limiter = createAuthenticationLimiter();
  router.get('/session', session);
  router.post('/logout', requireCsrf, logout);
  router.post('/challenge/cancel', requireCsrf, cancelVerification);
  router.post('/student', limiter, requireCsrf, requireAnonymous, validateBody(studentLoginSchema), studentLogin);
  router.post('/admin', limiter, requireCsrf, requireAnonymous, validateBody(adminLoginSchema), adminLogin);
  router.post('/admin/verify', limiter, requireCsrf, requireAnonymous, validateBody(adminVerificationSchema), verifyAdmin);
  router.post('/superadmin', limiter, requireCsrf, requireAnonymous, validateBody(superAdminLoginSchema), superAdminLogin);
  router.post('/superadmin/verify', limiter, requireCsrf, requireAnonymous, validateBody(superAdminVerificationSchema), verifySuperAdmin);
  return router;
}
