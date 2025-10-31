const express = require('express');
const { normalizeEvent } = require('../utils/parser');
const { addEvent, addAlert, getRecentEvents } = require('../services/alertService');
const { analyzeEvent } = require('../services/detector');
const { config } = require('../config/env');

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    if (!req.is('application/json')) {
      const err = new Error('Content-Type must be application/json');
      err.statusCode = 415;
      throw err;
    }

    const normalized = normalizeEvent(req.body);
    if (!normalized.sourceIP) {
      const err = new Error('sourceIP is required');
      err.statusCode = 400;
      throw err;
    }

    addEvent(normalized);

    const result = await analyzeEvent(normalized, getRecentEvents);
    if (result.threats.length > 0) {
      addAlert({
        id: `${normalized.sourceIP}-${normalized.timestamp}`,
        event: normalized,
        detectedAt: Date.now(),
        threats: result.threats,
        severity: result.severity
      });
    }

    return res.status(201).json({
      status: 'ok',
      service: config.serviceName,
      data: {
        event: normalized,
        threats: result.threats,
        severity: result.severity
      },
      message: result.threats.length ? 'Threats detected' : 'No threats detected'
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;

