import express from 'express';
import { getVillaDestinations } from './villaDestinationController';

const router = express.Router();

router.get('/', getVillaDestinations);

export default router;
