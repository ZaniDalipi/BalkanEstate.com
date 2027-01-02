import express from 'express';
import { acceptFile } from '../../uploads';
import {
  getCredentials,
  addCredential,
  updateCredential,
  deleteCredential,
  getAgentPublicCredentials,
} from './credentialController';
import { protect } from '../../../middleware/auth';

const router = express.Router();


// Public routes
router.get('/agent/:agentId', getAgentPublicCredentials);

// Protected routes (require authentication)
router.get('/', protect, getCredentials);
router.post('/', protect, acceptFile('document', 'document'), addCredential);
router.put('/:credentialId', protect, acceptFile('document', 'document'), updateCredential);
router.delete('/:credentialId', protect, deleteCredential);

export default router;
