import { Router } from 'express';
import { register, login, refresh } from '../controllers/authController.js';
import validate from '../middleware/validate.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import {
  registerValidators,
  loginValidators,
  refreshValidators,
} from '../validators/auth.validators.js';

const router = Router();

router.post('/register', authRateLimiter, registerValidators, validate, register);
router.post('/login', authRateLimiter, loginValidators, validate, login);
router.post('/refresh', authRateLimiter, refreshValidators, validate, refresh);

export default router;

