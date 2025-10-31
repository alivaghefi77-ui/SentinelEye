function normalizeEvent(input) {
  const event = input && typeof input === 'object' ? { ...input } : {};
  event.sourceIP = typeof event.sourceIP === 'string' ? event.sourceIP : '0.0.0.0';
  event.userAgent = typeof event.userAgent === 'string' ? event.userAgent : '';
  event.payload = typeof event.payload === 'string' ? event.payload : '';
  event.status = typeof event.status === 'string' ? event.status.toLowerCase() : 'unknown';
  event.timestamp = event.timestamp ? new Date(event.timestamp).getTime() : Date.now();
  event.path = typeof event.path === 'string' ? event.path : '';
  return event;
}

module.exports = { normalizeEvent };

