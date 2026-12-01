const { Router } = require('express');
const { refreshTokenFromCookie, signupHandler, loginHandler, logoutHandler, refreshHandler, sessionHandler, switchProfileHandler, changePasswordHandler, forgotPasswordHandler, resetPasswordHandler, listSessionsHandler, revokeSessionHandler, exportDataHandler } = require('./auth.controller');
const { validateRequest } = require('../../middleware/validateRequest');
const { registerSchema, loginSchema, logoutSchema, changePasswordSchema, forgotPasswordSchema, resetPasswordSchema } = require('./auth.schema');
const { authenticate } = require('../../middleware/authenticate');

const router = Router();
router.post('/signup',  validateRequest(registerSchema), signupHandler);
router.post('/login',   validateRequest(loginSchema),   loginHandler);
router.post('/logout',  authenticate, refreshTokenFromCookie, validateRequest(logoutSchema), logoutHandler);
router.post('/refresh', refreshTokenFromCookie, refreshHandler);
router.get('/session', authenticate, sessionHandler);
router.post('/switch-profile', authenticate, switchProfileHandler);
router.post('/change-password', authenticate, validateRequest(changePasswordSchema), changePasswordHandler);
router.post('/forgot-password', validateRequest(forgotPasswordSchema), forgotPasswordHandler);
router.post('/reset-password', validateRequest(resetPasswordSchema), resetPasswordHandler);
router.get('/sessions', authenticate, listSessionsHandler);
router.delete('/sessions/:id', authenticate, revokeSessionHandler);
router.get('/export-data', authenticate, exportDataHandler);

module.exports = router;
