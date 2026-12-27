import { Router } from 'express';
import { check as healthCheck } from '../controllers/health.controller.js';
import authRoutes from './auth.route.js';
import colorRoutes from './color.route.js';
import metaRoutes from './meta.route.js';
import paletteRoutes from './palette.route.js';
import userRoutes from './user.route.js';

const router = Router();

router.get('/health', healthCheck);
router.use('/auth', authRoutes);
router.use('/', userRoutes);
router.use('/colors', colorRoutes);
router.use('/palettes', paletteRoutes);
router.use('/', metaRoutes);

export default router;
