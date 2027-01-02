import express from 'express';
import { appStoreWebhook, googlePlayWebhook } from './storeController';

const router = express.Router();

// No sign-in: each message proves who sent it (Google's service account, Apple's certificate).
router.post('/google-play', googlePlayWebhook);
router.post('/app-store', appStoreWebhook);

export default router;
