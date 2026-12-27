import { Router } from 'express';
import * as colorController from '../controllers/color.controller.js';

const router = Router();

router.get('/', colorController.index);
router.post('/', colorController.store);
router.get('/:key', colorController.show);
router.delete('/:key', colorController.destroy);
router.post('/:key/like', colorController.like);

export default router;
