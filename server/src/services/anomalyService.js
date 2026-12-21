const Log = require('../models/Log');
const Alert = require('../models/Alert');
const { emit } = require('../socket');

const ERROR_LEVELS = ['ERROR', 'FATAL'];
const BUCKET_MIN = 5;
const BUCKET_MS = BUCKET_MIN * 60 * 1000;
const BASELINE_BUCKETS = 24; // 24 x 5 min = 2 hours of history
const Z_THRESHOLD = 3; // how many standard deviations above normal counts as unusual
const MIN_COUNT = 5; // ignore tiny spikes, however "unusual"
const MIN_STD = 1; // stops a flat baseline from making every blip look infinite
const COOLDOWN_MIN = 30; // one anomaly alert per service per 30 minutes

const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;

const stdDev = (values, avg = mean(values)) =>
  Math.sqrt(values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / values.length);

// How unusual is `value` compared with the baseline?
const zScore = (value, baseline) => {
  const avg = mean(baseline);
  const std = Math.max(stdDev(baseline, avg), MIN_STD);
  return { z: (value - avg) / std, mean: avg, std };
};

const detectAnomalies = async ({ now = Date.now() } = {}) => {
  const nowDate = new Date(now);
  const since = new Date(now - (BASELINE_BUCKETS + 1) * BUCKET_MS);

  // Error counts per service, per 5-minute bucket. Bucket 0 = the last 5 minutes.
  const rows = await Log.aggregate([
    { $match: { level: { $in: ERROR_LEVELS }, timestamp: { $gte: since, $lte: nowDate } } },
    {
      $group: {
        _id: {
          service: '$service',
          bucket: { $floor: { $divide: [{ $subtract: [nowDate, '$timestamp'] }, BUCKET_MS] } },
        },
        count: { $sum: 1 },
      },
    },
  ]);

  // Missing buckets mean zero errors, so start every series filled with zeros
  const byService = new Map();
  rows.forEach(({ _id, count }) => {
    const bucket = Number(_id.bucket);
    if (bucket > BASELINE_BUCKETS) return;
    if (!byService.has(_id.service)) byService.set(_id.service, new Array(BASELINE_BUCKETS + 1).fill(0));
    byService.get(_id.service)[bucket] = count;
  });

  const created = [];
  for (const [service, counts] of byService) {
    const current = counts[0];
    if (current < MIN_COUNT) continue;

    const { z, mean: avg, std } = zScore(current, counts.slice(1));
    if (z < Z_THRESHOLD) continue;

    const recent = await Alert.exists({
      type: 'anomaly',
      service,
      triggeredAt: { $gte: new Date(now - COOLDOWN_MIN * 60 * 1000) },
    });
    if (recent) continue;

    const alert = await Alert.create({
      type: 'anomaly',
      ruleName: 'Anomaly detected',
      service,
      levels: ERROR_LEVELS,
      count: current,
      threshold: Math.ceil(avg + Z_THRESHOLD * std), // the level that would have been "normal"
      windowMinutes: BUCKET_MIN,
      zScore: Math.round(z * 10) / 10,
      baselineMean: Math.round(avg * 10) / 10,
      message: `${service}: ${current} errors in the last ${BUCKET_MIN} min vs about ${avg.toFixed(1)} usual (z-score ${z.toFixed(1)})`,
      triggeredAt: nowDate,
    });
    emit('alert:new', alert);
    created.push(alert);
  }
  return created;
};

module.exports = { detectAnomalies, zScore, mean, stdDev };