import { Router } from 'express';
import {
  getEngineers,
  getEngineer,
  createEngineer,
  updateEngineer,
} from '../controllers/engineerController.js';
import { validateCreateEngineer } from '../validators/engineerValidator.js';

const router = Router();

router.get('/', getEngineers);
router.get('/:id', getEngineer);
router.post('/', validateCreateEngineer, createEngineer);
router.patch('/:id', updateEngineer);

export default router;
