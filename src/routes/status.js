const express = require('express');
const { config } = require('../config/env');
const { getStats } = require('../services/alertService');

const router = express.Router();

router.get('/', (req, res) => {
  const stats = getStats();
  return res.status(200).json({
    status: 'ok',
    service: config.serviceName,
    data: {
      uptimeSec: Math.round(process.uptime()),
      env: config.nodeEnv,
      stats
    },
    message: 'Service is healthy'
  });
});

module.exports = router;

