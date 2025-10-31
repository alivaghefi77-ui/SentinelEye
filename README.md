# 🛡 SentinelEye — AI‑Assisted Security Monitor

> A tiny, pragmatic Node.js microservice that inspects incoming application events in real time and flags suspicious behavior. Built to be easy to run, easy to extend, and secure by default.

<p align="left">
  <a href="https://nodejs.org/en/" target="_blank"><img alt="Node.js" src="https://img.shields.io/badge/node-%3E%3D18-339933?logo=node.js&logoColor=white"></a>
  <a href="https://expressjs.com/" target="_blank"><img alt="Express" src="https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white"></a>
  <a href="#docker" target="_self"><img alt="Docker Ready" src="https://img.shields.io/badge/Docker-Ready-2496ED?logo=docker&logoColor=white"></a>
  <a href="#license" target="_self"><img alt="License" src="https://img.shields.io/badge/License-MIT-blue"></a>
</p>

---

## Why SentinelEye?
I wanted a small, focused service I could drop behind an app or API to watch for obvious threat signals without the overhead of heavyweight SIEM tooling. SentinelEye uses simple, explainable rules so you can understand and tune what’s happening:

- Brute force login attempts (repeated failures from the same IP)
- SQL‑style injection patterns in payloads
- Suspicious or malformed user‑agents (bot hints)

All detections are kept in memory for simplicity and speed. If you need persistence, you can swap the storage later.

---

## Quickstart

```bash
# Clone and run
git clone https://github.com/alivaghefi77-ui/SentinelEye
cd SentinelEye
npm install
npm run dev

# Health check
curl -s http://localhost:8081/status | jq
```

Expected minimal response:
```json
{"service":"SentinelEye","status":"ok"}
```

---

## API

| Endpoint | Method | Description |
|---------|--------|-------------|
| `/status` | GET | Service health and basic stats |
| `/events` | POST | Submit an event for analysis |
| `/alerts` | GET | List current alerts (in memory) |
| `/reset` | DELETE | Reset in‑memory events and alerts |

### Event payload schema (POST `/events`)
```json
{
  "sourceIP": "string",      // required, e.g. "203.0.113.42"
  "userAgent": "string",     // optional but recommended
  "status": "success|failed", // optional; use "failed" for auth failures
  "payload": "string",       // optional request body/query (for inspection)
  "timestamp": 1730054400000  // optional ms since epoch; defaults to now
}
```

Example:
```bash
curl -s -X POST http://localhost:8081/events \
  -H 'Content-Type: application/json' \
  -d '{
    "sourceIP": "10.0.0.5",
    "userAgent": "Mozilla/5.0",
    "status": "failed",
    "payload": "username=admin&password=' OR 1=1 --"
  }' | jq
```

### Alerts (GET `/alerts`)
Returns an array of alerts with threats and severity. Example shape:
```json
{
  "status": "ok",
  "service": "SentinelEye",
  "data": {
    "count": 1,
    "alerts": [
      {
        "id": "10.0.0.5-1730054400000",
        "event": { /* normalized event */ },
        "detectedAt": 1730054400500,
        "threats": [
          { "type": "injection", "severity": "high", "score": 90, "details": { "matches": 2 } },
          { "type": "brute-force", "severity": "low", "score": 40, "details": { "failedAttempts": 3, "windowMs": 300000 } }
        ],
        "severity": "high"
      }
    ]
  },
  "message": "Alerts list"
}
```

---

## Detection engine (rule‑based, explainable)
- **Brute force**: multiple `status=failed` from the same `sourceIP` within a time window.
- **Injection**: SQL‑ish patterns (e.g., `SELECT ... FROM`, `DROP TABLE`, `' OR 1=1`, `--`).
- **Bot**: obviously automated or malformed `userAgent` values.

A simple scoring model maps to severity levels:
- `low` < 50
- `medium` 50–79
- `high` ≥ 80

Rules are in `src/services/detector.js`. Adjust thresholds/window via environment variables.

---

## Security & middleware
- `helmet`, `cors`, `express-rate-limit`
- JSON body limit of 10kb
- Centralized logging via `winston`
- Consistent JSON responses: `{ status, service, data, message }`

---

## Configuration
Environment variables (all optional):

```
PORT=8081
LOG_LEVEL=info
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=100
BRUTE_WINDOW_MS=300000
BRUTE_LOW=3
BRUTE_MEDIUM=5
BRUTE_HIGH=10
SERVICE_NAME=SentinelEye
NODE_ENV=development
TELEGRAM_BOT_TOKEN=123456:ABC... # optional, enable Telegram alerts
TELEGRAM_CHAT_ID=987654321      # optional, enable Telegram alerts
```

---

## Project structure
```
SentinelEye/
├── src/
│   ├── index.js            # Entry (HTTP server)
│   ├── app.js              # Express app (routes, middleware)
│   ├── routes/
│   │   ├── status.js
│   │   ├── events.js
│   │   └── alerts.js
│   ├── services/
│   │   ├── detector.js     # Rule-based detection logic
│   │   └── alertService.js # In-memory events/alerts
│   ├── utils/
│   │   ├── logger.js       # Winston logger
│   │   └── parser.js       # Event normalization
│   └── config/
│       └── env.js          # Env + defaults
├── tests/
│   ├── test_events.js
│   └── test_alerts.js
├── package.json
├── Dockerfile
├── docker-compose.yml
├── README.md
└── .gitignore
```

---

## Development & testing
```bash
# Dev
npm run dev

# Tests (Jest + Supertest)
npm test
```

---

## Docker
```bash
docker build -t sentineleye .
docker run -p 8081:8081 sentineleye
```
Or using Compose:
```bash
docker-compose up --build
```

---

## 🔔 Telegram Alert Integration
SentinelEye can automatically send high‑severity alerts to a Telegram chat.

Setup:
1. Create a bot using `@BotFather` and copy the Bot Token.
2. Get your Chat ID (e.g., via `@RawDataBot` or by adding the bot to a chat and querying `getUpdates`).
3. Add these to your `.env`:
   ```
   TELEGRAM_BOT_TOKEN=123456:ABC...
   TELEGRAM_CHAT_ID=987654321
   ```
4. Start the server and trigger test events (e.g., an obvious SQL injection).
5. You’ll receive instant notifications in Telegram like:
   > [🚨 SentinelEye] SQL Injection from 192.168.0.23 on /auth/login (Severity: HIGH)

Optional: quick test without generating threats
```bash
npm run test:telegram
```

---

## Roadmap
- Pluggable persistence (Redis/Postgres) for events/alerts
- Webhook/Queue integrations for alert forwarding
- OpenAPI/Swagger spec and UI
- Tunable rule weights and dynamic configuration

---

## Contributing
Issues and PRs are welcome! If you have ideas for new heuristics or integrations, open a discussion. Please include tests and keep responses consistent with the `{ status, service, data, message }` shape.

---

## License
MIT — see your repository’s chosen license file if you add one.

---

## Author
Developed by Ali Vaghefi — Backend & Network Security Engineer | DevSecOps Specialist
