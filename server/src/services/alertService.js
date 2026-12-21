const AlertRule = require('../models/AlertRule');
const Alert = require('../models/Alert');
const Log = require('../models/Log');
const { emit } = require('../socket');

const MINUTE = 60 * 1000;

// Runs tasks for the same key one at a time, so two logs arriving together
// cannot both pass the cooldown check and create duplicate alerts.
const queues = new Map();
const runExclusive = (key, task) => {
  const previous = queues.get(key) || Promise.resolve();
  const run = previous.then(task);
  const tail = run.catch(() => {});
  queues.set(key, tail);
  tail.then(() => {
    if (queues.get(key) === tail) queues.delete(key);
  });
  return run;
};

const evaluateRule = async (rule, service) => {
  const now = Date.now();

  // 1. Cooldown: skip if this rule already fired for this service recently
  if (rule.cooldownMinutes > 0) {
    const since = new Date(now - rule.cooldownMinutes * MINUTE);
    const recent = await Alert.exists({
      rule: rule._id,
      service,
      triggeredAt: { $gte: since },
    });
    if (recent) return null;
  }

  // 2. Count matching logs inside the rule's time window
  const windowStart = new Date(now - rule.windowMinutes * MINUTE);
const count = await Log.countDocuments({
  service,
  level: { $in: rule.levels },
  timestamp: {
    $gte: windowStart,
    $lte: new Date(now),
  },
});
  if (count < rule.threshold) return null;

   // 3. Threshold reached: record the alert and push it to open dashboards
  const alert = await Alert.create({
    rule: rule._id,
    ruleName: rule.name,
    service,
    levels: rule.levels,
    count,
    threshold: rule.threshold,
    windowMinutes: rule.windowMinutes,
    message: `${service}: ${count} ${rule.levels.join('/')} logs in the last ${rule.windowMinutes} min (threshold ${rule.threshold})`,
  });
  emit('alert:new', alert);
  return alert;
};

const evaluateRulesForLog = async (log) => {
  // Only rules that could be affected by this log
  const rules = await AlertRule.find({
    enabled: true,
    levels: log.level,
    service: { $in: ['*', log.service] },
  });

  const created = [];
  for (const rule of rules) {
    const alert = await runExclusive(`${rule._id}:${log.service}`, () =>
      evaluateRule(rule, log.service)
    );
    if (alert) created.push(alert);
  }
  return created;
};

module.exports = { evaluateRulesForLog };