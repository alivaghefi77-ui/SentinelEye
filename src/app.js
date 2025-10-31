const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { logger, requestLogger } = require('./utils/logger');
const { config } = require('./config/env');

// Routes
const statusRouter = require('./routes/status');
const eventsRouter = require('./routes/events');
const alertsRouter = require('./routes/alerts');

const app = express();

// Security and core middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));
app.use(requestLogger);

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false
});
app.use(limiter);

// Mount routers
app.use('/status', statusRouter);
app.use('/events', eventsRouter);
app.use('/alerts', alertsRouter);

// Reset route
app.delete('/reset', (req, res) => {
  const { resetAll } = require('./services/alertService');
  resetAll();
  return res.status(200).json({ status: 'ok', service: config.serviceName, data: { reset: true }, message: 'In-memory stores reset' });
});

// 404 handler
app.use((req, res) => {
  return res.status(404).json({ status: 'error', service: config.serviceName, data: null, message: 'Not found' });
});

// Centralized error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  logger.error({
    message: err.message,
    stack: config.nodeEnv === 'production' ? undefined : err.stack
  });
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    status: 'error',
    service: config.serviceName,
    data: null,
    message: statusCode === 500 ? 'Internal server error' : err.message
  });
});

module.exports = app;

