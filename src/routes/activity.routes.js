import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { activitiesRateLimiter } from '../middleware/rateLimit.js';
import validate from '../middleware/validate.js';
import {
  createActivityValidators,
  listActivitiesValidators,
  idParamValidator,
} from '../validators/activity.validators.js';
import {
  createActivity,
  listActivities,
  getActivity,
  deleteActivity,
} from '../controllers/activityController.js';

const router = Router();

router.use(authenticate, activitiesRateLimiter);

router.post('/', createActivityValidators, validate, createActivity);
router.get('/', listActivitiesValidators, validate, listActivities);
router.get('/:id', idParamValidator, validate, getActivity);
router.delete('/:id', idParamValidator, validate, deleteActivity);

export default router;

