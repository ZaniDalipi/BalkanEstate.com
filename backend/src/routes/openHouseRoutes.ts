import { limiterFor } from '../infrastructure/rateLimiting';
import express from 'express';
import { optionalAuth, protect } from '../middleware/auth';
import {
  deleteOpenHouse,
  deleteRsvp,
  getMyOpenHouses,
  getPropertyOpenHouses,
  postOpenHouse,
  postRsvp,
} from '../controllers/openHouseController';

const router = express.Router();

router.get('/mine', protect, getMyOpenHouses);
router.get('/property/:propertyId', optionalAuth, getPropertyOpenHouses);
router.post('/', protect, postOpenHouse);
router.delete('/:id', protect, deleteOpenHouse);
router.post('/:id/rsvp', limiterFor('rsvp'), optionalAuth, postRsvp);
router.delete('/:id/rsvp', limiterFor('rsvp'), optionalAuth, deleteRsvp);

export default router;
