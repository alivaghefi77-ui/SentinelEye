require('dotenv').config();

const config = {
  serviceName: process.env.SERVICE_NAME || 'SentinelEye',
  port: parseInt(process.env.PORT || '8081', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  logLevel: process.env.LOG_LEVEL || 'info',
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
  bruteForceThresholds: {
    low: parseInt(process.env.BRUTE_LOW || '3', 10),
    medium: parseInt(process.env.BRUTE_MEDIUM || '5', 10),
    high: parseInt(process.env.BRUTE_HIGH || '10', 10)
  },
  bruteForceWindowMs: parseInt(process.env.BRUTE_WINDOW_MS || '300000', 10), // 5 minutes
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_CHAT_ID
  }
};

module.exports = { config };

