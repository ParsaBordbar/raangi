import { Router } from 'express';
import * as paletteController from '../controllers/palette.controller.js';

const router = Router();

router.get('/', paletteController.index);
router.post('/', paletteController.store);
router.get('/:key', paletteController.show);
router.delete('/:key', paletteController.destroy);
router.post('/:key/like', paletteController.like);

export default router;
