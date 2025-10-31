const { config } = require('../config/env');
const { sendTelegramAlert } = require('./telegramNotifier');
const { logger } = require('../utils/logger');

function createThreat(type, severity, score, details) {
  return { type, severity, score, details };
}

function scoreToSeverity(score) {
  if (score >= 80) return 'high';
  if (score >= 50) return 'medium';
  return 'low';
}

function detectInjection(payloadRaw) {
  const payload = (payloadRaw || '').toUpperCase();
  const patterns = [
    /SELECT\s+.+\s+FROM/i,
    /INSERT\s+INTO/i,
    /UPDATE\s+.+\s+SET/i,
    /DROP\s+TABLE/i,
    /'\s*OR\s*1=1/i,
    /--/i
  ];

  const matches = patterns.filter((re) => re.test(payload));
  if (matches.length === 0) return null;

  let score = 50;
  if (/'\s*OR\s*1=1/i.test(payload) || /DROP\s+TABLE/i.test(payload)) score = 90;
  else if (/SELECT\s+.+\s+FROM/i.test(payload)) score = 70;

  return createThreat('injection', scoreToSeverity(score), score, { matches: matches.length });
}

function detectBot(userAgentRaw) {
  const ua = (userAgentRaw || '').toLowerCase();
  if (!ua || ua.length < 10) {
    return createThreat('bot', 'low', 30, { reason: 'empty_or_short_user_agent' });
  }
  if (/(bot|crawler|spider|scraper)/i.test(ua)) {
    return createThreat('bot', 'medium', 60, { reason: 'known_bot_indicator' });
  }
  if (/[^\x20-\x7E]/.test(ua)) {
    return createThreat('bot', 'low', 40, { reason: 'non_printable_chars' });
  }
  return null;
}

function detectBruteForce(event, recentEvents) {
  const windowMs = config.bruteForceWindowMs;
  const thresholds = config.bruteForceThresholds;
  const ip = event.sourceIP;
  const failedAttempts = recentEvents.filter(
    (e) => e.sourceIP === ip && e.status === 'failed'
  ).length;

  if (failedAttempts >= thresholds.high) {
    return createThreat('brute-force', 'high', 85, { failedAttempts, windowMs });
  }
  if (failedAttempts >= thresholds.medium) {
    return createThreat('brute-force', 'medium', 60, { failedAttempts, windowMs });
  }
  if (failedAttempts >= thresholds.low) {
    return createThreat('brute-force', 'low', 40, { failedAttempts, windowMs });
  }
  return null;
}

async function analyzeEvent(event, getRecentEventsFn) {
  const threats = [];

  // Injection
  const inj = detectInjection(event.payload);
  if (inj) threats.push(inj);

  // Bot
  const bot = detectBot(event.userAgent);
  if (bot) threats.push(bot);

  // Brute force based on recent events
  const recentEvents = typeof getRecentEventsFn === 'function'
    ? getRecentEventsFn(config.bruteForceWindowMs)
    : [];
  const brute = detectBruteForce(event, recentEvents);
  if (brute) threats.push(brute);

  // Overall severity: highest of all
  const severityOrder = { low: 1, medium: 2, high: 3 };
  const overallSeverity = threats.reduce((acc, t) =>
    severityOrder[t.severity] > (severityOrder[acc] || 0) ? t.severity : acc
  , 'low');

  // If high severity, attempt Telegram alert (non-blocking failure)
  if (overallSeverity === 'high' && threats.length > 0) {
    // choose the most severe/highest score threat for message context
    const highestThreat = threats.reduce((best, t) => (t.score > (best?.score || 0) ? t : best), threats[0]);
    const type = highestThreat.type || 'threat';
    const ip = event.sourceIP || 'unknown';
    const endpoint = event.path || event.endpoint || 'unknown';
    const msg = `[🚨 SentinelEye] ${type} from ${ip} on ${endpoint} (Severity: HIGH)`;
    try {
      await sendTelegramAlert(msg);
    } catch (err) {
      logger.error({ message: 'Telegram alert dispatch failed', error: err.message });
    }
  }

  return { threats, severity: overallSeverity };
}

module.exports = { analyzeEvent };

