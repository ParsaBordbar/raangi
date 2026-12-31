import express from 'express';
import { config } from './configs/config.js';
import { apiNotFound, errorHandler } from './middlewares/error.middleware.js';
import { rateLimitWrites } from './middlewares/rateLimit.middleware.js';
import { allowCors } from './middlewares/cors.middleware.js';
import { securityHeaders } from './middlewares/security.middleware.js';
import { attachSession } from './middlewares/session.middleware.js';
import routes from './routes/routes.js';
import ogRoutes from './routes/og.route.js';
import { indexHtmlWithOg } from './services/ogMeta.service.js';

const app = express();

app.disable('x-powered-by');
app.use(securityHeaders);
app.use('/og', ogRoutes);
app.use('/api', allowCors);
app.use('/api', express.json({ limit: config.jsonLimit }));
app.use('/api', attachSession);
app.use('/api', rateLimitWrites);
app.use('/api', routes);
app.use('/api', apiNotFound);

if (config.isProd) {
  // "index: false" so the SPA fallback below serves every HTML page —
  // it injects per-URL Open Graph tags (palette previews, app screenshot).
  app.use(express.static(config.paths.clientDist, { index: false }));
  app.get('/{*path}', (req, res) => {
    const base = `${req.protocol}://${req.get('host')}`;
    const [pathname, search = ''] = req.originalUrl.split('?');
    res.set('Cache-Control', 'no-cache');
    res.type('html').send(indexHtmlWithOg(base, base + req.originalUrl, pathname, search));
  });
}

app.use(errorHandler);

export default app;
