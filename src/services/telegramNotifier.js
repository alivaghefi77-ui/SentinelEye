const https = require('https');
const { logger } = require('../utils/logger');
const { config } = require('../config/env');

function buildTelegramUrl(botToken) {
  return `https://api.telegram.org/bot${botToken}/sendMessage`;
}

function postJson(urlString, body) {
  return new Promise((resolve, reject) => {
    try {
      const url = new URL(urlString);
      const payload = JSON.stringify(body);
      const options = {
        method: 'POST',
        hostname: url.hostname,
        path: url.pathname + url.search,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        }
      };

      const req = https.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            resolve({ statusCode: res.statusCode, body: data });
          } else {
            const err = new Error(`Telegram API responded with status ${res.statusCode}`);
            err.responseBody = data;
            reject(err);
          }
        });
      });

      req.on('error', reject);
      req.write(payload);
      req.end();
    } catch (err) {
      reject(err);
    }
  });
}

async function sendTelegramAlert(message) {
  const botToken = config.telegram && config.telegram.botToken;
  const chatId = config.telegram && config.telegram.chatId;

  if (!botToken || !chatId) {
    logger.warn({ message: 'Telegram config missing; skipping alert', hasBotToken: !!botToken, hasChatId: !!chatId });
    return false;
  }

  const url = buildTelegramUrl(botToken);
  const body = { chat_id: chatId, text: message };

  try {
    const response = await postJson(url, body);
    logger.info({ message: 'Telegram alert sent', statusCode: response.statusCode });
    return true;
  } catch (err) {
    logger.error({ message: 'Failed to send Telegram alert', error: err.message, stack: err.stack, responseBody: err.responseBody });
    return false;
  }
}

module.exports = { sendTelegramAlert };

