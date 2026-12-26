import express from 'express';
import { protect, restrictTo } from '../middleware/auth';
import * as achievements from '../modules/achievements';
import { acceptFile } from '../modules/uploads';

const { agencyIn, agencyManagersOnly, agentsOnly, namedOwner, ownAccount, userIn } = achievements;
const router = express.Router();
/** The certificate is optional; without one the form may also come as JSON. */
const certificate = acceptFile('document', 'document');

// An agent's own
router.get('/user/:userId', achievements.list(userIn));
router.post('/user', protect, agentsOnly, certificate, achievements.add(ownAccount));
router.put('/user/:achievementId', protect, agentsOnly, certificate, achievements.change(ownAccount));
router.delete('/user/:achievementId', protect, achievements.remove(ownAccount));

// An agency's
router.get('/agency/:agencyId', achievements.list(agencyIn));
router.post('/agency/:agencyId', protect, agencyManagersOnly, certificate, achievements.add(agencyIn));
router.put('/agency/:agencyId/:achievementId', protect, agencyManagersOnly, certificate, achievements.change(agencyIn));
router.delete('/agency/:agencyId/:achievementId', protect, agencyManagersOnly, achievements.remove(agencyIn));

// The uploaded certificate, for everybody who sees the page
router.get('/document/:type/:entityId/:achievementId', achievements.openDocument(namedOwner));

// Checked by our staff
router.post('/verify/:type/:entityId/:achievementId', protect, restrictTo('admin', 'super_admin'), achievements.verify(namedOwner));

export default router;
