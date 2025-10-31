const app = require('./app');
const { config } = require('./config/env');
const { logger } = require('./utils/logger');

const port = config.port;

const server = app.listen(port, () => {
  logger.info({
    message: `SentinelEye listening on port ${port}`,
    service: config.serviceName,
    env: config.nodeEnv
  });
});

process.on('SIGTERM', () => {
  logger.info({ message: 'SIGTERM received, shutting down gracefully' });
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  logger.info({ message: 'SIGINT received, shutting down gracefully' });
  server.close(() => process.exit(0));
});

module.exports = server;

