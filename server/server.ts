import app from './app.js';
import { config } from './configs/config.js';

const server = app.listen(config.port, config.host, () => {
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : config.port;
  console.log(`Perisan Colors listening on http://${config.host}:${port}`);
});

server.on('error', (error) => {
  console.error(error.message);
  process.exitCode = 1;
});
