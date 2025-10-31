const express = require('express');
const { getAlerts } = require('../services/alertService');
const { config } = require('../config/env');

const router = express.Router();

router.get('/', (req, res) => {
  const alerts = getAlerts();
  return res.status(200).json({
    status: 'ok',
    service: config.serviceName,
    data: {
      count: alerts.length,
      alerts
    },
    message: 'Alerts list'
  });
});

module.exports = router;

