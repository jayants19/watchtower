#!/usr/bin/env node
// Watchtower log generator: seed history, stream live traffic, or trigger an error burst.
const { randomUUID } = require('crypto');

if (typeof fetch !== 'function') {
  console.error('Node 18+ is required (built-in fetch).');
  process.exit(1);
}

const BASE = process.env.API_URL || 'http://localhost:5000';
const LEVELS = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'];
const LEVEL_WEIGHTS = [['DEBUG', 13], ['INFO', 70], ['WARN', 10], ['ERROR', 6], ['FATAL', 1]];

const GENERIC = {
  DEBUG: ['Cache lookup completed', 'Request payload validated', 'Connection pool stats collected'],
  INFO: ['Request handled', 'Health check passed', 'Background job finished'],
  WARN: ['Slow response detected', 'Retrying upstream call', 'Memory usage above 70%'],
  ERROR: ['Unhandled exception in request handler', 'Upstream service unavailable', 'Database query failed'],
  FATAL: ['Out of memory, shutting down worker', 'Unrecoverable database error'],
};

const MESSAGES = {
  'auth-api': {
    INFO: ['User logged in', 'Token refreshed', 'Password reset email queued', 'User logged out'],
    WARN: ['Multiple failed login attempts', 'Token close to expiry', 'Slow response from user store'],
    ERROR: ['Token verification failed', 'User store connection reset', 'Failed to hash password'],
  },
  'payment-api': {
    INFO: ['Payment authorized', 'Refund processed', 'Webhook delivered to merchant'],
    WARN: ['Payment gateway latency high', 'Retrying payment capture', 'Card issuer timeout, retrying'],
    ERROR: ['DB connection timeout', 'Payment gateway returned 502', 'Failed to capture payment'],
  },
  'order-api': {
    INFO: ['Order created', 'Order shipped', 'Inventory reserved'],
    WARN: ['Inventory low for item', 'Order processing slower than usual'],
    ERROR: ['Failed to reserve inventory', 'Order total mismatch', 'Message queue publish failed'],
  },
  'notification-service': {
    INFO: ['Email sent', 'SMS sent', 'Push notification delivered'],
    WARN: ['Email provider rate limited', 'Notification delivery delayed'],
    ERROR: ['SMTP connection refused', 'Push token invalid', 'Template rendering failed'],
  },
};
const SERVICE_NAMES = Object.keys(MESSAGES);

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const weighted = (pairs) => {
  const total = pairs.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [value, w] of pairs) {
    r -= w;
    if (r < 0) return value;
  }
  return pairs[0][0];
};

const makeLog = (service, level, date) => {
  const pool = (MESSAGES[service] && MESSAGES[service][level]) || GENERIC[level];
  return {
    service,
    level,
    message: pick(pool),
    ...(date ? { timestamp: date.toISOString() } : {}),
    metadata: { requestId: randomUUID().slice(0, 8), durationMs: rand(5, 900) },
  };
};

async function send(log) {
  const res = await fetch(`${BASE}/api/logs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(log),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
}

async function sendAll(logs, concurrency = 10) {
  let sent = 0;
  let failed = 0;
  let firstError = null;
  for (let i = 0; i < logs.length; i += concurrency) {
    const results = await Promise.allSettled(logs.slice(i, i + concurrency).map(send));
    results.forEach((r) => {
      if (r.status === 'fulfilled') sent += 1;
      else {
        failed += 1;
        firstError = firstError || r.reason;
      }
    });
  }
  if (firstError) throw Object.assign(firstError, { sent, failed });
  return { sent, failed };
}

// ---- Commands ----

async function seed(opts) {
  const hours = Number(opts.hours) || 24;
  const count = Number(opts.count) || 500;
  const now = Date.now();
  const logs = [];

  for (let i = 0; i < count; i += 1) {
    const when = new Date(now - Math.random() * hours * 3600000);
    logs.push(makeLog(pick(SERVICE_NAMES), weighted(LEVEL_WEIGHTS), when));
  }

  // A simulated incident so the chart has a story: payment-api errors spike
  const incidentStart = now - hours * 3600000 * 0.3;
  for (let i = 0; i < 40; i += 1) {
    const when = new Date(Math.min(now, incidentStart + rand(0, 20 * 60000)));
    logs.push(makeLog('payment-api', Math.random() < 0.9 ? 'ERROR' : 'FATAL', when));
  }

  console.log(`Seeding ${logs.length} logs across the last ${hours} hours...`);
  const { sent } = await sendAll(logs);
  console.log(`Done. ${sent} logs sent.`);
}

function stream(opts) {
  const rate = Number(opts.rate) || 5; // logs per second
  const duration = Number(opts.duration) || 0; // seconds, 0 = until Ctrl+C
  console.log(`Streaming ~${rate} logs/second${duration ? ` for ${duration}s` : ''}. Press Ctrl+C to stop.`);

  return new Promise((resolve) => {
    let sent = 0;
    let failed = 0;
    let warned = false;
    let stopped = false;

    const timer = setInterval(() => {
      send(makeLog(pick(SERVICE_NAMES), weighted(LEVEL_WEIGHTS)))
        .then(() => { sent += 1; })
        .catch((err) => {
          failed += 1;
          if (!warned) {
            warned = true;
            console.error(`Send failed: ${err.cause?.code || err.message}`);
          }
        });
    }, 1000 / rate);

    const report = setInterval(() => console.log(`sent ${sent}, failed ${failed}`), 5000);

    const stop = () => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      clearInterval(report);
      console.log(`Stopped. sent ${sent}, failed ${failed}`);
      resolve();
    };

    process.on('SIGINT', stop);
    if (duration > 0) setTimeout(stop, duration * 1000);
  });
}

async function burst(opts) {
  const service = opts.service || 'payment-api';
  const count = Number(opts.count) || 10;
  const level = (opts.level || 'ERROR').toUpperCase();
  if (!LEVELS.includes(level)) throw new Error(`level must be one of: ${LEVELS.join(', ')}`);

  console.log(`Sending ${count} ${level} logs from ${service}...`);
  const logs = Array.from({ length: count }, () => makeLog(service, level));
  const { sent } = await sendAll(logs, 1); // one at a time, so it plays out visibly
  console.log(`Sent ${sent} logs.`);

  const res = await fetch(`${BASE}/api/alerts?status=open&limit=3`);
  const body = await res.json();
  console.log(`Open alerts: ${body.openCount}`);
  (body.data || []).forEach((a) => console.log(`  - ${a.message}`));
}

// ---- CLI ----

const COMMANDS = { seed, stream, burst };

const usage = `
Usage: node scripts/generate-logs.js <command> [options]

  seed    [--hours 24] [--count 500]            Backfill history, including a payment-api incident
  stream  [--rate 5] [--duration 0]             Live traffic (logs/second; duration in seconds, 0 = forever)
  burst   [--service payment-api] [--count 10] [--level ERROR]   Rapid error burst to trigger alerts

Set API_URL to target another server (default http://localhost:5000).
`;

const [command, ...rest] = process.argv.slice(2);
const options = {};
for (let i = 0; i < rest.length; i += 2) options[rest[i].replace(/^--/, '')] = rest[i + 1];

(async () => {
  if (!COMMANDS[command]) {
    console.log(usage);
    process.exit(1);
  }
  try {
    await COMMANDS[command](options);
  } catch (err) {
    const refused = err.cause?.code === 'ECONNREFUSED';
    console.error(refused ? `Cannot reach ${BASE}. Is the server running?` : `Error: ${err.message}`);
    process.exit(1);
  }
})();