import { Router } from 'express';
import * as ogController from '../controllers/og.controller.js';

const router = Router();

// /og/palette/12.png — a saved palette from the library.
router.get('/palette/:key', ogController.paletteById);

// /og/palette.png?p=1ba6a0-23408f-f2ead8 — a palette mixed in the generator.
router.get('/palette.png', ogController.paletteByParam);

export default router;
