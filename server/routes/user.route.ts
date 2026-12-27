import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';

const router = Router();

router.patch('/me', userController.updateMe);
router.get('/users/:username', userController.getProfile);

export default router;
