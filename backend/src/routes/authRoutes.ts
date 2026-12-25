import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { requirePermission } from '../shared/authorization';
import {
  signup,
  login,
  getMe,
  updateProfile,
  setPublicKey,
  oauthCallback,
  switchRole,
  uploadAvatar,
  saveAvatarOptions,
  deleteAccount,
  setActiveRole,
  addRole,
  getEmailPreferences,
  updateEmailPreferences,
  unsubscribeFromEmails,
} from '../controllers/authController';
import {
  forgotPasswordHandler,
  resetPasswordHandler,
  refreshHandler,
  verifyEmailHandler,
  resendVerificationHandler,
  logoutHandler,
  logoutAllHandler,
  sessionsHandler,
  loginHistoryHandler,
  verifyPasswordHandler,
  changePasswordHandler,
  setPasswordHandler,
  changeEmailHandler,
  confirmChangeHandler,
  confirmSecondStepHandler,
  requireConfirmedChange,
  renewRecoveryCodesHandler,
  replaceSecondStepHandler,
  secondStepStatusHandler,
  setupSecondStepHandler,
  verifySecondStepHandler,
  rememberOAuthState,
  requireOAuthState,
} from '../modules/identity';
import { getUserStats, getAllAgents, syncStats, syncAllSubscriptionCounters } from '../controllers/userController';
import { protect } from '../middleware/auth';
import passport, { oauthStrategies } from '../config/passport';
import { decryptPayload } from '../middleware/decryptPayload';
import { getPublicKeyBase64 } from '../utils/payloadEncryption';
import { acceptFile } from '../modules/uploads';
import { buildFrontendRedirectUrl } from '../utils/redirectValidation';


const router = express.Router();

// Public key endpoint for client-side encryption
router.get('/encryption-key', (_req, res) => {
  res.json({ publicKey: getPublicKeyBase64() });
});

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *               - firstName
 *               - lastName
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *                 minLength: 8
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               phone:
 *                 type: string
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *       400:
 *         description: Invalid input
 *       409:
 *         description: An account with this email already exists (code EMAIL_TAKEN)
 *       429:
 *         $ref: '#/components/responses/RateLimited'
 */
router.post('/signup', limiterFor('signup'), decryptPayload, signup);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 token:
 *                   type: string
 *                 refreshToken:
 *                   type: string
 *       401:
 *         description: Invalid credentials
 *       429:
 *         $ref: '#/components/responses/RateLimited'
 */
router.post('/login', limiterFor('login'), decryptPayload, login);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout current session
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post('/logout', protect, logoutHandler);

/**
 * @swagger
 * /api/auth/logout-all:
 *   post:
 *     summary: Logout from all devices
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out from all devices
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
router.post('/logout-all', protect, logoutAllHandler);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
/** Two-step sign-in of admin accounts. The first three go with the ticket of the first step. */
router.post('/two-step/setup', limiterFor('login'), setupSecondStepHandler);
router.post('/two-step/confirm', limiterFor('login'), confirmSecondStepHandler);
router.post('/two-step/verify', limiterFor('login'), verifySecondStepHandler);
router.get('/two-step', protect, secondStepStatusHandler);
router.post('/two-step/recovery-codes', protect, renewRecoveryCodesHandler);
router.post('/two-step/replace', protect, replaceSecondStepHandler);

router.get('/me', protect, getMe);
router.put('/profile', protect, decryptPayload, updateProfile);
router.post('/set-public-key', protect, setPublicKey);
router.post('/switch-role', protect, switchRole);
router.get('/my-stats', protect, getUserStats);
router.post('/sync-stats', protect, syncStats);
router.post('/sync-all-subscriptions', protect, requirePermission('billing.manage'), requireConfirmedChange, syncAllSubscriptionCounters);
router.get('/agents', getAllAgents);
router.post('/upload-avatar', protect, acceptFile('photo', 'avatar'), uploadAvatar);
router.post('/save-avatar-options', protect, saveAvatarOptions);

// Token management
router.post('/refresh-token', limiterFor('refresh'), refreshHandler);
router.get('/sessions', protect, sessionsHandler);
router.get('/login-history', protect, loginHistoryHandler);

// Email verification routes (rate limited to prevent brute-force and email flooding)
router.post('/verify-email', limiterFor('recovery'), verifyEmailHandler);
router.post('/resend-verification', limiterFor('recovery'), resendVerificationHandler);

// Password reset routes with rate limiting
router.post('/forgot-password', limiterFor('recovery'), decryptPayload, forgotPasswordHandler);
router.post('/reset-password', limiterFor('recovery'), decryptPayload, resetPasswordHandler);
router.post('/confirm-change', protect, confirmChangeHandler);
router.post('/verify-password', protect, decryptPayload, verifyPasswordHandler);
router.post('/change-password', protect, decryptPayload, changePasswordHandler);
router.post('/change-email', protect, decryptPayload, changeEmailHandler);
router.post('/set-password', protect, decryptPayload, setPasswordHandler);
router.post('/delete-account', protect, decryptPayload, deleteAccount);

// Role management routes
router.post('/set-active-role', protect, setActiveRole);
router.post('/add-role', protect, addRole);

// Email preferences & unsubscribe routes
router.get('/email-preferences', protect, getEmailPreferences);
router.put('/email-preferences', protect, updateEmailPreferences);
router.get('/unsubscribe', unsubscribeFromEmails); // Public route - no auth needed

// OAuth providers endpoint - returns which providers are available
router.get('/oauth/providers', (req, res) => {
  res.json({
    providers: {
      google: !!oauthStrategies.google,
      apple: !!oauthStrategies.apple,
    }
  });
});

// Google OAuth routes - only register if Google strategy is configured
if (oauthStrategies.google) {
  router.get(
    '/google',
    (req, res, next) => passport.authenticate('google', { session: false, scope: ['profile', 'email'], state: rememberOAuthState(res) })(req, res, next)
  );
  router.get(
    '/google/callback',
    requireOAuthState('google_auth_failed'),
    passport.authenticate('google', { session: false, failureRedirect: buildFrontendRedirectUrl('/auth/callback', { error: 'google_auth_failed' }) }),
    oauthCallback
  );
}

// Apple OAuth routes - only register if Apple strategy is configured
if (oauthStrategies.apple) {
  router.get(
    '/apple',
    (req, res, next) => passport.authenticate('apple', { session: false, state: rememberOAuthState(res) })(req, res, next)
  );
  router.get(
    '/apple/callback',
    requireOAuthState('apple_auth_failed'),
    passport.authenticate('apple', { session: false, failureRedirect: buildFrontendRedirectUrl('/auth/callback', { error: 'apple_auth_failed' }) }),
    oauthCallback
  );
}

export default router;
