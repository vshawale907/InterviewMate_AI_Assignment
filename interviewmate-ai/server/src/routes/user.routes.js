import { Router } from 'express';
import { changePassword, updateProfile } from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  changePasswordValidator,
  updateProfileValidator,
} from '../validators/user.validator.js';

const router = Router();

router.use(protect);

router.put('/profile', updateProfileValidator, validate, updateProfile);
router.put('/change-password', changePasswordValidator, validate, changePassword);

export default router;
