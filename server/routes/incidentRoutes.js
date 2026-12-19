import { Router } from 'express';
import {
  getIncidents,
  getIncident,
  createIncident,
  updateIncident,
  addIncidentNote,
  deleteIncident,
  getAnalytics,
} from '../controllers/incidentController.js';
import {
  validateCreateIncident,
  validateUpdateIncident,
  validateTimelineNote,
} from '../validators/incidentValidator.js';

const router = Router();

router.get('/analytics', getAnalytics);
router.get('/', getIncidents);
router.get('/:id', getIncident);
router.post('/', validateCreateIncident, createIncident);
router.patch('/:id', validateUpdateIncident, updateIncident);
router.post('/:id/notes', validateTimelineNote, addIncidentNote);
router.delete('/:id', deleteIncident);

export default router;
