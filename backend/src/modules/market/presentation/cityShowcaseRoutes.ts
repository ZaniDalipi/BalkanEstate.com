import express from 'express';
import { getCityShowcase } from './cityShowcaseController';

const router = express.Router();

router.get('/', getCityShowcase);

export default router;
