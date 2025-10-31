let events = [];
let alerts = [];

function addEvent(event) {
  events.push(event);
  return event;
}

function addAlert(alert) {
  alerts.push(alert);
  return alert;
}

function getAlerts() {
  return alerts.slice();
}

function getEvents() {
  return events.slice();
}

function getRecentEvents(windowMs) {
  const now = Date.now();
  return events.filter(e => now - (e.timestamp || 0) <= windowMs);
}

function resetAll() {
  events = [];
  alerts = [];
}

function getStats() {
  return {
    eventsCount: events.length,
    alertsCount: alerts.length
  };
}

module.exports = {
  addEvent,
  addAlert,
  getAlerts,
  getEvents,
  getRecentEvents,
  resetAll,
  getStats
};

