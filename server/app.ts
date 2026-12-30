import express from 'express';
import { config } from './configs/config.js';
import { apiNotFound, errorHandler } from './middlewares/error.middleware.js';
import { rateLimitWrites } from './middlewares/rateLimit.middleware.js';
import { allowCors } from './middlewares/cors.middleware.js';
import { securityHeaders } from './middlewares/security.middleware.js';
import { attachSession } from './middlewares/session.middleware.js';
import routes from './routes/routes.js';

const app = express();

app.disable('x-powered-by');
app.use(securityHeaders);
app.use('/api', allowCors);
app.use('/api', express.json({ limit: config.jsonLimit }));
app.use('/api', attachSession);
app.use('/api', rateLimitWrites);
app.use('/api', routes);
app.use('/api', apiNotFound);

if (config.isProd) {
  app.use(express.static(config.paths.clientDist));
  app.get('/{*path}', (_req, res) => {
    res.sendFile('index.html', { root: config.paths.clientDist });
  });
}

app.use(errorHandler);

export default app;
