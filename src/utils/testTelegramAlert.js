const { sendTelegramAlert } = require('../services/telegramNotifier');

(async () => {
  const ok = await sendTelegramAlert('Ping from SentinelEye');
  // eslint-disable-next-line no-console
  console.log(ok ? 'Telegram ping sent ✅' : 'Telegram ping failed ❌');
  process.exit(ok ? 0 : 1);
})();

