import { Router } from 'express';
import {
  getIncidents,
  getIncident,
  createIncident,
  updateIncident,
  updateIncidentStatus,
  assignIncidentEngineer,
  addIncidentNote,
  deleteIncident,
  getAnalytics,
} from '../controllers/incidentController.js';
import {
  validateCreateIncident,
  validateUpdateIncident,
  validateStatusUpdate,
  validateAssignEngineer,
  validateTimelineNote,
} from '../validators/incidentValidator.js';

const router = Router();

router.get('/analytics', getAnalytics);
router.get('/', getIncidents);
router.get('/:id', getIncident);
router.post('/', validateCreateIncident, createIncident);
router.patch('/:id', validateUpdateIncident, updateIncident);
router.patch('/:id/status', validateStatusUpdate, updateIncidentStatus);
router.patch('/:id/assign', validateAssignEngineer, assignIncidentEngineer);
router.post('/:id/notes', validateTimelineNote, addIncidentNote);
router.delete('/:id', deleteIncident);

export default router;
